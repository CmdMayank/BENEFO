import hashlib
import json
import uuid
from datetime import date, datetime, timezone
from decimal import Decimal
from typing import Any, Dict, List, Optional, Tuple


def compute_sha256(data: str) -> str:
    return hashlib.sha256(data.encode("utf-8")).hexdigest()


class ThreeValuedResult:
    PASS = "T"
    FAIL = "F"
    UNKNOWN = "U"


def evaluate_op_all(children_results: List[Tuple[str, Any]]) -> str:
    outcomes = [r[0] for r in children_results]
    if ThreeValuedResult.FAIL in outcomes:
        return ThreeValuedResult.FAIL
    if ThreeValuedResult.UNKNOWN in outcomes:
        return ThreeValuedResult.UNKNOWN
    return ThreeValuedResult.PASS


def evaluate_op_any(children_results: List[Tuple[str, Any]]) -> str:
    outcomes = [r[0] for r in children_results]
    if ThreeValuedResult.PASS in outcomes:
        return ThreeValuedResult.PASS
    if ThreeValuedResult.UNKNOWN in outcomes:
        return ThreeValuedResult.UNKNOWN
    return ThreeValuedResult.FAIL


def evaluate_op_not(child_result: str) -> str:
    if child_result == ThreeValuedResult.PASS:
        return ThreeValuedResult.FAIL
    if child_result == ThreeValuedResult.FAIL:
        return ThreeValuedResult.PASS
    return ThreeValuedResult.UNKNOWN


def get_field_value(field: str, facts: dict) -> Any:
    parts = field.split(".")
    curr = facts
    for part in parts:
        if isinstance(curr, dict) and part in curr:
            curr = curr[part]
        else:
            return None
    return curr


def format_condition_description(field: str, op: str, value: Any, actual: Any, outcome: str, is_negated: bool = False) -> str:
    field_labels = {
        "beneficiary.age": "Age",
        "beneficiary.gender": "Gender",
        "profile.state": "State of Residence",
        "profile.residenceType": "Area Type",
        "profile.annualFamilyIncome": "Annual Family Income",
        "profile.primaryOccupation": "Primary Occupation",
        "profile.socialCategory": "Social Category",
        "profile.landHoldingAcres": "Land Holding (Acres)",
        "profile.hasCultivableLand": "Cultivable Land Ownership",
        "profile.hasPuccaHouse": "Pucca House Ownership",
        "profile.isIncomeTaxPayee": "Income Tax Payee Status",
        "profile.isGovernmentEmployee": "Government Employee Status",
        "profile.bankAccountLinked": "Bank Account Linked",
        "profile.hasRationCard": "Ration Card Possession",
    }
    name = field_labels.get(field, field)

    if outcome == ThreeValuedResult.PASS:
        if is_negated:
            return f"Exclusion check passed: You are not an {name}."
        if op == "gte":
            return f"{name} condition satisfied: {actual} (Required: >= {value})."
        elif op == "lte":
            return f"{name} condition satisfied: {actual} (Cap: <= {value})."
        elif op == "eq":
            return f"{name} matches required criteria: {value}."
        elif op == "between":
            return f"{name} condition satisfied: {actual} (Between {value[0]} and {value[1]})."
        elif op == "in":
            return f"{name} is recognized among eligible categories."
        return f"{name} requirement satisfied."

    elif outcome == ThreeValuedResult.FAIL:
        if is_negated:
            return f"Mandatory exclusion applies: Citizen is recorded as {name}."
        if op == "gte":
            return f"{name} not met: You are {actual} (Required: at least {value})."
        elif op == "lte":
            return f"{name} of ₹{actual:,} exceeds the ceiling of ₹{value:,}." if "income" in field.lower() else f"{name} of {actual} exceeds the limit of {value}."
        elif op == "eq":
            return f"{name} ({actual}) does not match required value ({value})."
        elif op == "between":
            return f"{name} ({actual}) is outside the required range of {value[0]} to {value[1]}."
        elif op == "in":
            return f"{name} ({actual}) is not in eligible list ({', '.join(str(v) for v in value)})."
        return f"{name} criteria not satisfied."

    else:
        return f"{name} is not recorded in your profile. Please provide this fact."


def evaluate_leaf_rule(node: dict, facts: dict, is_negated: bool = False) -> Tuple[str, dict]:
    rule_id = node.get("ruleId", str(uuid.uuid4())[:8])
    field = node.get("field", "")
    op = node.get("operator", "")
    target = node.get("value")
    source_ids = node.get("sourceIds", [])

    actual = get_field_value(field, facts)

    # Missing or null facts evaluate strictly to UNKNOWN
    if actual is None:
        check = {
            "ruleId": rule_id,
            "outcome": "unknown",
            "field": field,
            "reason": f"Fact '{field}' is missing or not recorded in profile.",
            "sourceIds": source_ids,
            "conditionText": format_condition_description(field, op, target, actual, ThreeValuedResult.UNKNOWN, is_negated),
        }
        return ThreeValuedResult.UNKNOWN, check

    # Numerical coercion where safe
    outcome = ThreeValuedResult.FAIL
    try:
        if op == "eq":
            outcome = ThreeValuedResult.PASS if actual == target else ThreeValuedResult.FAIL
        elif op == "ne":
            outcome = ThreeValuedResult.PASS if actual != target else ThreeValuedResult.FAIL
        elif op == "gt":
            outcome = ThreeValuedResult.PASS if float(actual) > float(target) else ThreeValuedResult.FAIL
        elif op == "gte":
            outcome = ThreeValuedResult.PASS if float(actual) >= float(target) else ThreeValuedResult.FAIL
        elif op == "lt":
            outcome = ThreeValuedResult.PASS if float(actual) < float(target) else ThreeValuedResult.FAIL
        elif op == "lte":
            outcome = ThreeValuedResult.PASS if float(actual) <= float(target) else ThreeValuedResult.FAIL
        elif op == "between":
            outcome = ThreeValuedResult.PASS if float(target[0]) <= float(actual) <= float(target[1]) else ThreeValuedResult.FAIL
        elif op == "in":
            outcome = ThreeValuedResult.PASS if actual in target else ThreeValuedResult.FAIL
        elif op == "not_in":
            outcome = ThreeValuedResult.PASS if actual not in target else ThreeValuedResult.FAIL
        elif op == "exists":
            outcome = ThreeValuedResult.PASS if actual is not None else ThreeValuedResult.FAIL
    except (ValueError, TypeError):
        outcome = ThreeValuedResult.FAIL

    effective_outcome = evaluate_op_not(outcome) if is_negated else outcome

    check = {
        "ruleId": rule_id,
        "outcome": "pass" if effective_outcome == ThreeValuedResult.PASS else ("fail" if effective_outcome == ThreeValuedResult.FAIL else "unknown"),
        "field": field,
        "reason": f"Evaluated {field} {op} {target} with actual value {actual}.",
        "sourceIds": source_ids,
        "conditionText": format_condition_description(field, op, target, actual, effective_outcome, is_negated),
    }
    return effective_outcome, check


def evaluate_node(node: dict, facts: dict, checks_accumulator: List[dict], is_negated: bool = False) -> str:
    op = node.get("op")

    if op == "all":
        children = node.get("children", [])
        results = []
        for child in children:
            res = evaluate_node(child, facts, checks_accumulator, is_negated)
            results.append((res, None))
        return evaluate_op_all(results)

    elif op == "any":
        children = node.get("children", [])
        results = []
        for child in children:
            res = evaluate_node(child, facts, checks_accumulator, is_negated)
            results.append((res, None))
        return evaluate_op_any(results)

    elif op == "not":
        child = node.get("child", {})
        child_res = evaluate_node(child, facts, checks_accumulator, is_negated=not is_negated)
        return child_res

    else:
        # Leaf rule
        effective_outcome, check = evaluate_leaf_rule(node, facts, is_negated)
        checks_accumulator.append(check)
        return effective_outcome


def evaluate_scheme_eligibility(
    rules_json: dict,
    profile_dict: dict,
    scheme_metadata: dict,
) -> dict:
    facts = {
        "profile": profile_dict,
        "beneficiary": {
            "age": profile_dict.get("age"),
            "gender": profile_dict.get("gender"),
        },
    }

    checks = []
    root_node = rules_json.get("root", {})
    root_result = evaluate_node(root_node, facts, checks, is_negated=False)

    satisfied_conditions = []
    unsatisfied_conditions = []
    missing_conditions = []
    missing_fields = []

    for chk in checks:
        text = chk.get("conditionText", "")
        if chk["outcome"] == "pass":
            satisfied_conditions.append(text)
        elif chk["outcome"] == "fail":
            unsatisfied_conditions.append(text)
        else:
            missing_conditions.append(text)
            field_name = chk["field"].replace("profile.", "").replace("beneficiary.", "")
            missing_fields.append({
                "field": field_name,
                "reason": f"Required to evaluate rule {chk['ruleId']}.",
            })

    if root_result == ThreeValuedResult.PASS:
        status_verdict = "eligible"
        explanation = f"You meet all established eligibility criteria for {scheme_metadata.get('name', 'this scheme')}."
    elif root_result == ThreeValuedResult.FAIL:
        status_verdict = "not_eligible"
        reasons_summary = "; ".join(unsatisfied_conditions[:2]) if unsatisfied_conditions else "One or more mandatory exclusions apply."
        explanation = f"You do not meet the criteria for this scheme: {reasons_summary}"
    else:
        status_verdict = "needs_information"
        missing_summary = ", ".join(m["field"] for m in missing_fields[:3])
        explanation = f"We need additional information ({missing_summary}) to complete your eligibility assessment."

    return {
        "status": status_verdict,
        "satisfiedConditions": satisfied_conditions,
        "unsatisfiedConditions": unsatisfied_conditions,
        "missingConditions": missing_conditions,
        "missingFields": missing_fields,
        "checks": checks,
        "explanation": explanation,
        "inputDigest": compute_sha256(json.dumps(facts, sort_keys=True, default=str)),
    }
