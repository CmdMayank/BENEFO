import uuid
from datetime import date
from decimal import Decimal
from typing import Any, Dict, List, Optional
from fastapi import APIRouter, Depends, status
from pydantic import BaseModel, Field

from app.core.auth import AuthenticatedUser, get_current_user
from app.core.db import get_db_connection
from app.core.errors import (
    AppException,
    ConflictException,
    ResourceNotFoundException,
)

router = APIRouter()


class CitizenProfileDTO(BaseModel):
    version: Optional[int] = 1
    fullName: Optional[str] = None
    nativeName: Optional[str] = None
    dateOfBirth: Optional[str] = None
    age: Optional[int] = None
    gender: Optional[str] = None
    mobileNumber: Optional[str] = None
    email: Optional[str] = None
    preferredLanguage: Optional[str] = "en"

    state: Optional[str] = None
    district: Optional[str] = None
    cityVillage: Optional[str] = None
    residenceType: Optional[str] = None
    pincode: Optional[str] = None

    maritalStatus: Optional[str] = None
    familySize: Optional[int] = 1
    dependentsCount: Optional[int] = 0
    annualFamilyIncome: Optional[float] = None
    primaryOccupation: Optional[str] = None
    secondaryOccupation: Optional[str] = None
    employmentStatus: Optional[str] = None
    disabilityStatus: Optional[str] = "None"
    educationLevel: Optional[str] = None

    socialCategory: Optional[str] = None
    landHoldingAcres: Optional[float] = None
    hasCultivableLand: Optional[bool] = None
    hasPuccaHouse: Optional[bool] = None
    hasKisanCreditCard: Optional[bool] = None
    isIncomeTaxPayee: Optional[bool] = None
    isGovernmentEmployee: Optional[bool] = None

    bankAccountLinked: Optional[bool] = None
    aadhaarSeeded: Optional[bool] = None
    hasRationCard: Optional[bool] = None
    hasAyushmanCard: Optional[bool] = None
    rationCardType: Optional[str] = None


def compute_age(dob_str: Optional[str]) -> Optional[int]:
    if not dob_str:
        return None
    try:
        dob = date.fromisoformat(str(dob_str).split("T")[0])
        today = date.today()
        if dob > today:
            return None
        return today.year - dob.year - ((today.month, today.day) < (dob.month, dob.day))
    except (ValueError, TypeError):
        return None


def calculate_completion_score(profile: dict) -> int:
    key_fields = [
        profile.get("fullName"),
        profile.get("age"),
        profile.get("gender"),
        profile.get("mobileNumber"),
        profile.get("state"),
        profile.get("district"),
        profile.get("cityVillage"),
        profile.get("residenceType"),
        profile.get("annualFamilyIncome"),
        profile.get("primaryOccupation"),
        profile.get("socialCategory"),
        profile.get("landHoldingAcres") is not None,
        profile.get("bankAccountLinked"),
        profile.get("hasRationCard"),
    ]
    filled = sum(1 for f in key_fields if f is not None and f != "" and f is not False)
    return round((filled / len(key_fields)) * 100)


def row_to_profile_dict(row: tuple, columns: List[str]) -> dict:
    d = dict(zip(columns, row))
    dob = d.get("date_of_birth")
    dob_str = dob.isoformat() if dob else None
    income = float(d["annual_family_income"]) if d.get("annual_family_income") is not None else None
    land = float(d["land_holding_acres"]) if d.get("land_holding_acres") is not None else None

    profile = {
        "version": d.get("profile_version", 1),
        "fullName": d.get("full_name"),
        "nativeName": d.get("native_name"),
        "dateOfBirth": dob_str,
        "age": compute_age(dob_str),
        "gender": d.get("gender"),
        "mobileNumber": d.get("mobile_number"),
        "email": d.get("email"),
        "preferredLanguage": d.get("language", "en"),
        "state": d.get("state"),
        "district": d.get("district"),
        "cityVillage": d.get("city_village"),
        "residenceType": d.get("residence_type"),
        "pincode": d.get("pincode"),
        "maritalStatus": d.get("marital_status"),
        "familySize": d.get("family_size", 1),
        "dependentsCount": d.get("dependents_count", 0),
        "annualFamilyIncome": income,
        "primaryOccupation": d.get("primary_occupation"),
        "secondaryOccupation": d.get("secondary_occupation"),
        "employmentStatus": d.get("employment_status"),
        "disabilityStatus": d.get("disability_status") or "None",
        "educationLevel": d.get("education_level"),
        "socialCategory": d.get("social_category"),
        "landHoldingAcres": land,
        "hasCultivableLand": d.get("has_cultivable_land"),
        "hasPuccaHouse": d.get("has_pucca_house"),
        "hasKisanCreditCard": d.get("has_kisan_credit_card"),
        "isIncomeTaxPayee": d.get("is_income_tax_payee"),
        "isGovernmentEmployee": d.get("is_government_employee"),
        "bankAccountLinked": d.get("bank_account_linked"),
        "aadhaarSeeded": d.get("aadhaar_seeded"),
        "hasRationCard": d.get("has_ration_card"),
        "hasAyushmanCard": d.get("has_ayushman_card"),
        "rationCardType": d.get("ration_card_type"),
    }
    return profile


COLUMNS = [
    "id", "user_id", "profile_version", "full_name", "native_name",
    "date_of_birth", "gender", "mobile_number", "email", "language",
    "state", "district", "city_village", "residence_type", "pincode",
    "marital_status", "family_size", "dependents_count", "annual_family_income",
    "primary_occupation", "secondary_occupation", "employment_status",
    "disability_status", "education_level", "social_category", "land_holding_acres",
    "has_cultivable_land", "has_pucca_house", "has_kisan_credit_card",
    "is_income_tax_payee", "is_government_employee", "bank_account_linked",
    "aadhaar_seeded", "has_ration_card", "has_ayushman_card", "rationCardType" if False else "ration_card_type",
]


@router.get("/profile/me")
@router.get("/profile")
async def get_profile(
    current_user: AuthenticatedUser = Depends(get_current_user),
):
    with get_db_connection(user_id=str(current_user.id)) as conn:
        with conn.cursor() as cur:
            cur.execute(f"""
                SELECT {", ".join(COLUMNS)}
                FROM benefo.profiles
                WHERE user_id = %s;
            """, (current_user.id,))
            row = cur.fetchone()

            if not row:
                # Bootstrap profile on the fly if missing
                cur.execute("""
                    INSERT INTO benefo.profiles (user_id, email, language)
                    VALUES (%s, %s, 'en')
                    ON CONFLICT (user_id) DO NOTHING;
                """, (current_user.id, current_user.email))
                cur.execute(f"SELECT {', '.join(COLUMNS)} FROM benefo.profiles WHERE user_id = %s;", (current_user.id,))
                row = cur.fetchone()

    profile_dict = row_to_profile_dict(row, COLUMNS)
    score = calculate_completion_score(profile_dict)

    return {
        "success": True,
        "profile": profile_dict,
        "completionScore": score,
        "profileVersion": profile_dict["version"],
    }


@router.put("/profile/me")
@router.put("/profile")
async def update_profile(
    body: CitizenProfileDTO,
    current_user: AuthenticatedUser = Depends(get_current_user),
):
    with get_db_connection(user_id=str(current_user.id)) as conn:
        with conn.cursor() as cur:
            # 1. Fetch current profile version
            cur.execute("SELECT profile_version FROM benefo.profiles WHERE user_id = %s FOR UPDATE;", (current_user.id,))
            ver_row = cur.fetchone()
            if not ver_row:
                raise ResourceNotFoundException("Profile not found.")

            current_version = ver_row[0]
            if body.version is not None and body.version != current_version:
                raise ConflictException(
                    code="PROFILE_VERSION_CONFLICT",
                    message=f"Profile version conflict. Current version is {current_version}.",
                    details={"currentVersion": current_version, "suppliedVersion": body.version},
                )

            # 2. Check dependents vs family size
            family_size = body.familySize or 1
            dependents = body.dependentsCount or 0
            if dependents >= family_size:
                raise AppException(
                    status_code=422,
                    code="INVALID_FAMILY_SIZE",
                    message="Dependents count must be strictly less than total family size.",
                )

            # 3. Update profile
            new_version = current_version + 1
            cur.execute("""
                UPDATE benefo.profiles SET
                    profile_version = %s,
                    full_name = COALESCE(%s, full_name),
                    native_name = %s,
                    date_of_birth = %s,
                    gender = %s,
                    mobile_number = %s,
                    email = COALESCE(%s, email),
                    language = COALESCE(%s, language),
                    state = %s,
                    district = %s,
                    city_village = %s,
                    residence_type = %s,
                    pincode = %s,
                    marital_status = %s,
                    family_size = %s,
                    dependents_count = %s,
                    annual_family_income = %s,
                    primary_occupation = %s,
                    secondary_occupation = %s,
                    employment_status = %s,
                    disability_status = %s,
                    education_level = %s,
                    social_category = %s,
                    land_holding_acres = %s,
                    has_cultivable_land = %s,
                    has_pucca_house = %s,
                    has_kisan_credit_card = %s,
                    is_income_tax_payee = %s,
                    is_government_employee = %s,
                    bank_account_linked = %s,
                    aadhaar_seeded = %s,
                    has_ration_card = %s,
                    has_ayushman_card = %s,
                    ration_card_type = %s,
                    updated_at = now()
                WHERE user_id = %s
                RETURNING id;
            """, (
                new_version,
                body.fullName,
                body.nativeName,
                body.dateOfBirth,
                body.gender,
                body.mobileNumber,
                body.email,
                body.preferredLanguage,
                body.state,
                body.district,
                body.cityVillage,
                body.residenceType,
                body.pincode,
                body.maritalStatus,
                family_size,
                dependents,
                Decimal(str(body.annualFamilyIncome)) if body.annualFamilyIncome is not None else None,
                body.primaryOccupation,
                body.secondaryOccupation,
                body.employmentStatus,
                body.disabilityStatus,
                body.educationLevel,
                body.socialCategory,
                Decimal(str(body.landHoldingAcres)) if body.landHoldingAcres is not None else None,
                body.hasCultivableLand,
                body.hasPuccaHouse,
                body.hasKisanCreditCard,
                body.isIncomeTaxPayee,
                body.isGovernmentEmployee,
                body.bankAccountLinked,
                body.aadhaarSeeded,
                body.hasRationCard,
                body.hasAyushmanCard,
                body.rationCardType,
                current_user.id,
            ))

            # Fetch fresh updated record
            cur.execute(f"SELECT {', '.join(COLUMNS)} FROM benefo.profiles WHERE user_id = %s;", (current_user.id,))
            updated_row = cur.fetchone()

    profile_dict = row_to_profile_dict(updated_row, COLUMNS)
    score = calculate_completion_score(profile_dict)

    return {
        "success": True,
        "profile": profile_dict,
        "completionScore": score,
        "profileVersion": new_version,
    }
