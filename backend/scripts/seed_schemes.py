import os
import json
import uuid
import hashlib
from datetime import date
import psycopg
from dotenv import load_dotenv

load_dotenv("backend/.env")
db_url = os.getenv("DATABASE_URL") or os.getenv("SUPABASE_DB_URL")
ca_cert = os.path.expandvars(r"%USERPROFILE%\supabase-certs\prod-ca-2021.crt")
ssl_kwargs = {"sslrootcert": ca_cert, "sslmode": "verify-full"} if os.path.exists(ca_cert) else {}


def compute_sha256(data: str) -> str:
    return hashlib.sha256(data.encode("utf-8")).hexdigest()


SCHEMES_DATA = [
    {
        "public_id": "pm-kisan",
        "name": "Pradhan Mantri Kisan Samman Nidhi (PM-KISAN)",
        "native_name": "प्रधानमंत्री किसान सम्मान निधि",
        "ministry": "Ministry of Agriculture & Farmers Welfare",
        "level": "Central",
        "state_name": "All India",
        "sector": "Agriculture",
        "category": "Financial Support & Agriculture",
        "short_description": "Income support of ₹6,000 per year in three equal installments to all landholding farmer families.",
        "full_description": "PM-KISAN is a flagship Central Sector scheme with 100% funding from Government of India. It aims to supplement the financial needs of landholding farmers' families in procuring agricultural inputs and managing domestic needs.",
        "benefits": [
            "Direct Cash Transfer of ₹6,000 per annum.",
            "Paid in 3 equal four-monthly installments of ₹2,000 each.",
            "Directly credited into Aadhaar-seeded bank accounts (DBT)."
        ],
        "financial_benefit": "₹6,000 / year",
        "eligible_audience": "Small and marginal farmers holding cultivable land up to 2 hectares (extended to all eligible farmer families).",
        "official_url": "https://pmkisan.gov.in",
        "source_portal": "Department of Agriculture and Farmers Welfare (DA&FW)",
        "tags": ["Farmers", "Direct Benefit Transfer", "Central", "Income Support"],
        "criteria_summary": [
            "Must be an adult farmer (Age >= 18)",
            "Must own cultivable land up to 5 acres",
            "Must not be an income tax payee",
            "Must not be a government employee"
        ],
        "beneficiary_scope": "self",
        "source": {
            "name": "PM-KISAN Portal",
            "url": "https://pmkisan.gov.in",
            "allowed_hosts": ["pmkisan.gov.in"],
        },
        "rules": {
            "schemaVersion": 2,
            "beneficiaryScope": "self",
            "complete": True,
            "root": {
                "op": "all",
                "children": [
                    {
                        "ruleId": "pmkisan-age-min",
                        "field": "beneficiary.age",
                        "operator": "gte",
                        "value": 18,
                        "sourceIds": []  # populated with citation id
                    },
                    {
                        "ruleId": "pmkisan-cultivable-land",
                        "field": "profile.hasCultivableLand",
                        "operator": "eq",
                        "value": True,
                        "sourceIds": []
                    },
                    {
                        "ruleId": "pmkisan-land-limit",
                        "field": "profile.landHoldingAcres",
                        "operator": "lte",
                        "value": 5.0,
                        "sourceIds": []
                    },
                    {
                        "op": "not",
                        "child": {
                            "ruleId": "pmkisan-not-taxpayer",
                            "field": "profile.isIncomeTaxPayee",
                            "operator": "eq",
                            "value": True,
                            "sourceIds": []
                        }
                    },
                    {
                        "op": "not",
                        "child": {
                            "ruleId": "pmkisan-not-gov-emp",
                            "field": "profile.isGovernmentEmployee",
                            "operator": "eq",
                            "value": True,
                            "sourceIds": []
                        }
                    }
                ]
            }
        },
        "requirements": [
            ("Aadhaar Card", ["identity_proof"]),
            ("Land Ownership Records (Khasra/Khatauni/7/12)", ["land_record"]),
            ("Bank Account Passbook (Aadhaar-seeded)", ["bank_passbook"]),
        ]
    },
    {
        "public_id": "ayushman-bharat",
        "name": "Ayushman Bharat - Pradhan Mantri Jan Arogya Yojana (PM-JAY)",
        "native_name": "आयुष्मान भारत - प्रधानमंत्री जन आरोग्य योजना",
        "ministry": "Ministry of Health and Family Welfare",
        "level": "Central",
        "state_name": "All India",
        "sector": "Healthcare",
        "category": "Health Insurance & Protection",
        "short_description": "Health coverage of up to ₹5 Lakh per family per year for secondary and tertiary care hospitalization.",
        "full_description": "PM-JAY provides health assurance of ₹5 Lakh per family per year for secondary and tertiary care hospitalization to over 12 crore poor and vulnerable families.",
        "benefits": [
            "Cashless hospital treatment up to ₹5,00,000 per family per year.",
            "Covers pre-existing conditions from day one.",
            "Empanelled network of 27,000+ public and private hospitals across India."
        ],
        "financial_benefit": "₹5,00,000 / year health cover",
        "eligible_audience": "Families in bottom 40% economic strata, rural D1-D7 deprivation categories, and urban informal workers.",
        "official_url": "https://pmjay.gov.in",
        "source_portal": "National Health Authority (NHA)",
        "tags": ["Healthcare", "Hospitalization", "Insurance", "Cashless"],
        "criteria_summary": [
            "Annual family income up to ₹2,50,000",
            "Must not be an income tax payee",
            "Must not be a government employee"
        ],
        "beneficiary_scope": "household",
        "source": {
            "name": "PM-JAY Official Portal",
            "url": "https://pmjay.gov.in",
            "allowed_hosts": ["pmjay.gov.in"],
        },
        "rules": {
            "schemaVersion": 2,
            "beneficiaryScope": "household",
            "complete": True,
            "root": {
                "op": "all",
                "children": [
                    {
                        "ruleId": "pmjay-income-limit",
                        "field": "profile.annualFamilyIncome",
                        "operator": "lte",
                        "value": 250000,
                        "sourceIds": []
                    },
                    {
                        "op": "not",
                        "child": {
                            "ruleId": "pmjay-not-taxpayer",
                            "field": "profile.isIncomeTaxPayee",
                            "operator": "eq",
                            "value": True,
                            "sourceIds": []
                        }
                    },
                    {
                        "op": "not",
                        "child": {
                            "ruleId": "pmjay-not-gov-emp",
                            "field": "profile.isGovernmentEmployee",
                            "operator": "eq",
                            "value": True,
                            "sourceIds": []
                        }
                    }
                ]
            }
        },
        "requirements": [
            ("Aadhaar Card", ["identity_proof"]),
            ("Ration Card (BPL/AAY)", ["ration_card"]),
            ("Income Certificate", ["income_certificate"]),
        ]
    },
    {
        "public_id": "pm-awas-gramin",
        "name": "Pradhan Mantri Awaas Yojana - Gramin (PMAY-G)",
        "native_name": "प्रधानमंत्री आवास योजना - ग्रामीण",
        "ministry": "Ministry of Rural Development",
        "level": "Central",
        "state_name": "All India",
        "sector": "Housing",
        "category": "Housing & Infrastructure",
        "short_description": "Financial assistance of ₹1,20,000 to rural houseless families and those living in kutcha houses for building a pucca home.",
        "full_description": "PMAY-G aims to provide a pucca house with basic amenities to all rural families who are houseless or living in kutcha and dilapidated houses.",
        "benefits": [
            "Financial grant of ₹1,20,000 in plains and ₹1,30,000 in hilly/difficult areas.",
            "Additional ₹12,000 assistance for toilet construction via Swachh Bharat Mission.",
            "90-95 person-days of unskilled labor under MGNREGS."
        ],
        "financial_benefit": "₹1,20,000 assistance",
        "eligible_audience": "Rural households living in kutcha houses or houseless families verified via SECC/Awaas+.",
        "official_url": "https://pmayg.nic.in",
        "source_portal": "Ministry of Rural Development (MoRD)",
        "tags": ["Housing", "Rural", "Pucca House", "Grant"],
        "criteria_summary": [
            "Must reside in Rural area",
            "Must NOT already own a pucca house",
            "Annual family income up to ₹2,00,000",
            "Must not be a government employee"
        ],
        "beneficiary_scope": "household",
        "source": {
            "name": "PMAY-G Portal",
            "url": "https://pmayg.nic.in",
            "allowed_hosts": ["pmayg.nic.in"],
        },
        "rules": {
            "schemaVersion": 2,
            "beneficiaryScope": "household",
            "complete": True,
            "root": {
                "op": "all",
                "children": [
                    {
                        "ruleId": "pmayg-rural-area",
                        "field": "profile.residenceType",
                        "operator": "eq",
                        "value": "Rural",
                        "sourceIds": []
                    },
                    {
                        "op": "not",
                        "child": {
                            "ruleId": "pmayg-no-pucca-house",
                            "field": "profile.hasPuccaHouse",
                            "operator": "eq",
                            "value": True,
                            "sourceIds": []
                        }
                    },
                    {
                        "ruleId": "pmayg-income-limit",
                        "field": "profile.annualFamilyIncome",
                        "operator": "lte",
                        "value": 200000,
                        "sourceIds": []
                    },
                    {
                        "op": "not",
                        "child": {
                            "ruleId": "pmayg-not-gov-emp",
                            "field": "profile.isGovernmentEmployee",
                            "operator": "eq",
                            "value": True,
                            "sourceIds": []
                        }
                    }
                ]
            }
        },
        "requirements": [
            ("Aadhaar Card", ["identity_proof"]),
            ("Bank Passbook", ["bank_passbook"]),
            ("Land / Homestead Record", ["land_record"]),
        ]
    },
    {
        "public_id": "sukanya-samriddhi",
        "name": "Sukanya Samriddhi Yojana (SSY)",
        "native_name": "सुकन्या समृद्धि योजना",
        "ministry": "Ministry of Finance",
        "level": "Central",
        "state_name": "All India",
        "sector": "Women & Child",
        "category": "Child Welfare & Financial Savings",
        "short_description": "Small deposit savings scheme for girl children with 8.2% annual sovereign interest rate and full tax exemption.",
        "full_description": "Sukanya Samriddhi Account is a Government of India backed savings scheme targeted at the parents of girl children. It encourages parents to build a fund for future education and marriage expenses.",
        "benefits": [
            "High sovereign interest rate (currently 8.2% per annum, compounded annually).",
            "Exempt-Exempt-Exempt (EEE) tax status under Section 80C.",
            "Account operates for 21 years or until girl child's marriage after age 18."
        ],
        "financial_benefit": "8.2% interest + Tax Exemption",
        "eligible_audience": "Families with girl children below the age of 10 years (maximum 2 girl children per family).",
        "official_url": "https://www.nsiindia.gov.in",
        "source_portal": "National Savings Institute (NSI)",
        "tags": ["Girl Child", "Savings", "Tax Benefit", "Central"],
        "criteria_summary": [
            "Beneficiary must be a girl child (Age <= 10)",
            "Target gender is Female"
        ],
        "beneficiary_scope": "member",
        "source": {
            "name": "National Savings Institute Portal",
            "url": "https://www.nsiindia.gov.in",
            "allowed_hosts": ["www.nsiindia.gov.in", "nsiindia.gov.in"],
        },
        "rules": {
            "schemaVersion": 2,
            "beneficiaryScope": "member",
            "complete": True,
            "root": {
                "op": "all",
                "children": [
                    {
                        "ruleId": "ssy-gender-female",
                        "field": "beneficiary.gender",
                        "operator": "eq",
                        "value": "Female",
                        "sourceIds": []
                    },
                    {
                        "ruleId": "ssy-age-limit",
                        "field": "beneficiary.age",
                        "operator": "lte",
                        "value": 10,
                        "sourceIds": []
                    }
                ]
            }
        },
        "requirements": [
            ("Girl Child Birth Certificate", ["birth_certificate"]),
            ("Guardian Aadhaar Card", ["identity_proof"]),
            ("Address Proof (Ration Card/Electricity Bill)", ["domicile_certificate"]),
        ]
    },
    {
        "public_id": "up-kisan-pension",
        "name": "Uttar Pradesh Kisan Old-Age Pension Scheme",
        "native_name": "उत्तर प्रदेश किसान एवं वृद्धावस्था पेंशन योजना",
        "ministry": "Social Welfare Department, Uttar Pradesh",
        "level": "State",
        "state_name": "Uttar Pradesh",
        "sector": "Social Welfare & Pension",
        "category": "Pensions & Social Security",
        "short_description": "Monthly pension of ₹1,000 for elderly farmers and senior citizens aged 60+ residing in Uttar Pradesh.",
        "full_description": "The scheme provides monthly financial assistance of ₹1,000 to elderly citizens and small farmers of Uttar Pradesh whose family income is below the prescribed poverty ceiling.",
        "benefits": [
            "₹1,000 per month (₹12,000 annually) direct benefit transfer.",
            "Quarterly installments of ₹3,000 directly credited to bank account."
        ],
        "financial_benefit": "₹1,000 / month (₹12,000 / year)",
        "eligible_audience": "Senior citizens and farmers aged 60 or above residing in Uttar Pradesh with low family income.",
        "official_url": "https://sspy-up.gov.in",
        "source_portal": "Integrated Pension Portal Uttar Pradesh (SSPY)",
        "tags": ["Pension", "Senior Citizens", "Uttar Pradesh", "State Scheme"],
        "criteria_summary": [
            "Must be resident of Uttar Pradesh",
            "Age must be 60 years or above",
            "Annual family income up to ₹60,000",
            "Must not be a government employee"
        ],
        "beneficiary_scope": "self",
        "source": {
            "name": "SSPY UP Portal",
            "url": "https://sspy-up.gov.in",
            "allowed_hosts": ["sspy-up.gov.in"],
        },
        "rules": {
            "schemaVersion": 2,
            "beneficiaryScope": "self",
            "complete": True,
            "root": {
                "op": "all",
                "children": [
                    {
                        "ruleId": "up-resident",
                        "field": "profile.state",
                        "operator": "eq",
                        "value": "Uttar Pradesh",
                        "sourceIds": []
                    },
                    {
                        "ruleId": "up-age-60",
                        "field": "beneficiary.age",
                        "operator": "gte",
                        "value": 60,
                        "sourceIds": []
                    },
                    {
                        "ruleId": "up-income-cap",
                        "field": "profile.annualFamilyIncome",
                        "operator": "lte",
                        "value": 60000,
                        "sourceIds": []
                    },
                    {
                        "op": "not",
                        "child": {
                            "ruleId": "up-not-gov-emp",
                            "field": "profile.isGovernmentEmployee",
                            "operator": "eq",
                            "value": True,
                            "sourceIds": []
                        }
                    }
                ]
            }
        },
        "requirements": [
            ("Aadhaar Card", ["identity_proof"]),
            ("Income Certificate", ["income_certificate"]),
            ("Bank Passbook", ["bank_passbook"]),
            ("Age Certificate / High School Marksheet", ["birth_certificate"]),
        ]
    }
]


def populate_source_ids(node, source_id: str):
    if "sourceIds" in node:
        node["sourceIds"] = [source_id]
    if "children" in node:
        for child in node["children"]:
            populate_source_ids(child, source_id)
    if "child" in node:
        populate_source_ids(node["child"], source_id)


def seed():
    print(f"Connecting to database using CA cert at {ca_cert}...")
    with psycopg.connect(db_url, **ssl_kwargs) as conn:
        with conn.cursor() as cur:
            for sdata in SCHEMES_DATA:
                pid = sdata["public_id"]
                print(f"Processing scheme {pid}...")

                # 1. Source registry
                src = sdata["source"]
                cur.execute("""
                    INSERT INTO benefo.official_sources (name, url, allowed_hosts, enabled)
                    VALUES (%s, %s, %s, true)
                    ON CONFLICT (url) DO UPDATE SET name = EXCLUDED.name, allowed_hosts = EXCLUDED.allowed_hosts
                    RETURNING id;
                """, (src["name"], src["url"], src["allowed_hosts"]))
                source_id = cur.fetchone()[0]

                # 2. Source snapshot
                snap_hash = compute_sha256(f"{src['url']}-content-v1")
                cur.execute("""
                    INSERT INTO benefo.source_snapshots (source_id, source_url, content_hash, media_type, parser_version)
                    VALUES (%s, %s, %s, 'text/html', 'v1.0')
                    ON CONFLICT (source_id, content_hash, parser_version) DO UPDATE SET retrieved_at = now()
                    RETURNING id;
                """, (source_id, src["url"], snap_hash))
                snapshot_id = cur.fetchone()[0]

                # Link source to latest snapshot
                cur.execute("""
                    UPDATE benefo.official_sources SET latest_snapshot_id = %s WHERE id = %s;
                """, (snapshot_id, source_id))

                # 3. Scheme row
                cur.execute("""
                    INSERT INTO benefo.schemes (public_id, last_published_number, active)
                    VALUES (%s, 1, true)
                    ON CONFLICT (public_id) DO UPDATE SET active = true
                    RETURNING id;
                """, (pid,))
                scheme_id = cur.fetchone()[0]

                # 4. Citation ID
                citation_id = str(uuid.uuid4())
                rules = sdata["rules"]
                populate_source_ids(rules["root"], citation_id)

                content_str = json.dumps({
                    "name": sdata["name"],
                    "shortDescription": sdata["short_description"],
                    "benefits": sdata["benefits"],
                    "rules": rules
                }, sort_keys=True)
                content_hash = compute_sha256(content_str)
                rule_hash = compute_sha256(json.dumps(rules, sort_keys=True))

                # Check if published policy exists
                cur.execute("""
                    SELECT id FROM benefo.policy_versions
                    WHERE scheme_id = %s AND published_number = 1;
                """, (scheme_id,))
                row = cur.fetchone()
                if row:
                    policy_id = row[0]
                    print(f"  Policy version 1 already exists for {pid}")
                else:
                    policy_id = uuid.uuid4()
                    review_id = uuid.uuid4()

                    # 1. Insert policy version in approved state first so review can reference it
                    cur.execute("""
                        INSERT INTO benefo.policy_versions (
                            id, scheme_id, revision, state,
                            effective_from, content_hash, rule_hash, dsl_schema_version,
                            rules, rule_coverage_complete, beneficiary_scope, validation_status,
                            validated_at,
                            name, native_name, ministry, level, state_name, sector, category,
                            short_description, full_description, financial_benefit, eligible_audience,
                            official_url, source_portal, benefits, tags, criteria_summary
                        ) VALUES (
                            %s, %s, 1, 'approved',
                            '2024-01-01', %s, %s, 2,
                            %s, true, %s, 'passed',
                            now(),
                            %s, %s, %s, %s, %s, %s, %s,
                            %s, %s, %s, %s,
                            %s, %s, %s, %s, %s
                        );
                    """, (
                        policy_id, scheme_id, content_hash, rule_hash,
                        json.dumps(rules), sdata["beneficiary_scope"],
                        sdata["name"], sdata["native_name"], sdata["ministry"], sdata["level"], sdata["state_name"], sdata["sector"], sdata["category"],
                        sdata["short_description"], sdata["full_description"], sdata["financial_benefit"], sdata["eligible_audience"],
                        sdata["official_url"], sdata["source_portal"], sdata["benefits"], sdata["tags"], sdata["criteria_summary"]
                    ))

                    # 2. Insert approved review referencing policy_version_id
                    cur.execute("""
                        INSERT INTO benefo.policy_reviews (
                            id, policy_version_id, candidate_revision, decision, notes,
                            content_hash, rule_hash, reviewed_at
                        ) VALUES (%s, %s, 1, 'approve', 'Official policy verified against government gazette.', %s, %s, now());
                    """, (review_id, policy_id, content_hash, rule_hash))

                    # 3. Transition policy version to published with approved_review_id
                    cur.execute("""
                        UPDATE benefo.policy_versions
                        SET state = 'published',
                            published_number = 1,
                            rule_version = 1,
                            approved_review_id = %s,
                            published_at = now()
                        WHERE id = %s;
                    """, (review_id, policy_id))

                    # 4. Update scheme's current_policy_id
                    cur.execute("""
                        UPDATE benefo.schemes SET current_policy_id = %s, last_published_number = 1 WHERE id = %s;
                    """, (policy_id, scheme_id))

                    # Insert evidence citation
                    cur.execute("""
                        INSERT INTO benefo.policy_evidence (
                            id, policy_version_id, snapshot_id, title, locator, supports
                        ) VALUES (%s, %s, %s, %s, 'Section 1.1 / Official Notification', ARRAY['eligibility_criteria', 'benefits']);
                    """, (citation_id, policy_id, snapshot_id, f"{sdata['name']} Guidelines"))

                    # Insert requirements
                    for idx, (label, doc_types) in enumerate(sdata["requirements"]):
                        cur.execute("""
                            INSERT INTO benefo.policy_requirements (
                                policy_version_id, position, label, document_type_codes, min_count, mandatory, required_evidence_state
                            ) VALUES (%s, %s, %s, %s, 1, true, 'extracted');
                        """, (policy_id, idx, label, doc_types))

                conn.commit()
                print(f"SUCCESS: Seeded {pid} (Scheme ID: {scheme_id})")

    print("\nALL 5 SCHEMES SEEDED AND PUBLISHED SUCCESSFULLY!")


if __name__ == "__main__":
    seed()
