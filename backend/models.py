from pydantic import BaseModel
from typing import List, Optional

class FaceVerificationRequest(BaseModel):
    descriptor: List[float]

class ClassToggleRequest(BaseModel):
    teacher_id: str
    is_on: bool
    subject: str
    current_status: str
    status_message: Optional[str] = None

class AttendanceRecordRequest(BaseModel):
    student_id: str
    is_present: bool

class AssignmentCreateRequest(BaseModel):
    teacher_id: str
    title: str
    description: str
    deadline: int # Timestamp

class GatePassActionRequest(BaseModel):
    pass_id: str
    status: str # "approved" | "rejected"
class UserRegistrationRequest(BaseModel):
    full_name: str
    email: str
    password: str
    branch: str
    role: str = "teacher"
    descriptor: List[float]

# --- New Models for Advanced Features ---

class TimetableSlot(BaseModel):
    time: str
    subject: str
    teacherId: str

class TimetableUpdate(BaseModel):
    day_division: str # e.g., "Monday_DivA"
    schedule: List[TimetableSlot]

class AttendanceLogRequest(BaseModel):
    classId: str
    division: str
    subject: str
    presentStudents: List[str] # List of Student UIDs

class CareerEventRequest(BaseModel):
    type: str # "Hackathon" | "Fest" | "Mentorship"
    postedBy: str # Teacher UID
    title: str
    content: str
    links: Optional[List[str]] = []
    imageUrl: Optional[str] = None
