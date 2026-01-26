from fastapi import FastAPI, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
import firebase_admin
from firebase_admin import credentials, firestore, auth, db as rtdb
from typing import List
import numpy as np
from models import FaceVerificationRequest, ClassToggleRequest, AttendanceRecordRequest, GatePassActionRequest, UserRegistrationRequest, AssignmentCreateRequest, TimetableUpdate, AttendanceLogRequest, CareerEventRequest

app = FastAPI(title="Campus Command Hub Backend")

# CORS setup
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

import os

# Firebase Admin Initialization
db = None
try:
    # Use path relative to the script file for robustness
    current_dir = os.path.dirname(os.path.abspath(__file__))
    key_path = os.path.join(current_dir, "serviceAccountKey.json")
    
    if os.path.exists(key_path):
        cred = credentials.Certificate(key_path)
        firebase_admin.initialize_app(cred, {
            "databaseURL": "https://techsprint-edu-default-rtdb.firebaseio.com/"
        })
        db = firestore.client()
    else:
        print(f"WARNING: {key_path} not found.")
except Exception as e:
    print(f"WARNING: Firebase could not be initialized: {e}")
    print("Please place 'serviceAccountKey.json' in the backend directory.")

@app.post("/auth/register")
async def register_user(request: UserRegistrationRequest):
    if db is None:
        raise HTTPException(status_code=503, detail="Firebase not initialized. Check serviceAccountKey.json")
    try:
        # 1. Create user in Firebase Auth
        user_record = auth.create_user(
            email=request.email,
            password=request.password,
            display_name=request.full_name
        )
        
        # 2. Store face and metadata in Firestore
        db.collection("users").document(user_record.uid).set({
            "uid": user_record.uid,
            "full_name": request.full_name,
            "email": request.email,
            "role": request.role,
            "branch": request.branch,
            "faceVector": request.descriptor,
            "createdAt": firestore.SERVER_TIMESTAMP
        })
        
        return {"status": "success", "uid": user_record.uid}
    except Exception as e:
        print(f"Registration error: {e}")
        raise HTTPException(status_code=400, detail=str(e))

@app.post("/auth/verify")
async def verify_face(request: FaceVerificationRequest):
    if db is None:
        # Development bypass: allow login if backend is not configured for easy testing
        return {
            "status": "success", 
            "uid": "dev_user", 
            "full_name": "Dev Instructor",
            "email": "dev@example.com",
            "role": "teacher", 
            "branch": "Computer Science"
        }
        # raise HTTPException(status_code=503, detail="Firebase not initialized. Check serviceAccountKey.json")
    try:
        users_ref = db.collection("users").where("role", "==", "teacher").stream()
        live_descriptor = np.array(request.descriptor)
        
        for user in users_ref:
            user_data = user.to_dict()
            if "faceVector" in user_data:
                stored_descriptor = np.array(user_data["faceVector"])
                # Euclidean Distance
                dist = np.linalg.norm(live_descriptor - stored_descriptor)
                if dist < 0.55:
                    return {
                        "status": "success", 
                        "uid": user.id, 
                        "full_name": user_data.get("full_name", "User"),
                        "email": user_data.get("email"),
                        "role": user_data.get("role"), 
                        "branch": user_data.get("branch")
                    }
        
        raise HTTPException(status_code=401, detail="Authentication failed")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

import traceback

@app.post("/classes/toggle")
async def toggle_class(request: ClassToggleRequest):
    if db is None:
        raise HTTPException(status_code=503, detail="Firebase not initialized. Check serviceAccountKey.json")
    try:
        # Update Firestore - using teacher_id as the document ID for simplicity in this hub
        # or searching if it's already there
        class_docs = db.collection("classes").where("teacherId", "==", request.teacher_id).limit(1).get()
        
        update_data = {
            "teacherId": request.teacher_id,
            "isOn": request.is_on,
            "subject": request.subject,
            "currentStatus": request.current_status,
            "statusMessage": request.status_message,
            "lastUpdated": firestore.SERVER_TIMESTAMP
        }
        
        if class_docs:
            class_docs[0].reference.update(update_data)
        else:
            # Create a new record if it doesn't exist
            db.collection("classes").add(update_data)
            
        # Also update Realtime Database
        try:
            rtdb.reference(f"active_classes/{request.teacher_id}").set({
                "isOn": request.is_on,
                "status": request.current_status,
                "message": request.status_message,
                "subject": request.subject
            })
        except Exception as rtdb_err:
            print(f"RTDB Warning: {rtdb_err}")
            # Don't fail the whole request if only RTDB fails, but log it
            
        return {"status": "success"}
    except Exception as e:
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/assignments/create")
async def create_assignment(request: AssignmentCreateRequest):
    if db is None:
        raise HTTPException(status_code=503, detail="Firebase not initialized")
    try:
        # Get teacher branch for filtering
        teacher_doc = db.collection("users").document(request.teacher_id).get()
        branch = teacher_doc.to_dict().get("branch") if teacher_doc.exists else "General"
        
        doc_ref = db.collection("assignments").add({
            "teacherId": request.teacher_id,
            "branch": branch,
            "title": request.title,
            "description": request.description,
            "deadline": request.deadline,
            "status": "active",
            "submissions": 0,
            "createdAt": firestore.SERVER_TIMESTAMP
        })
        return {"status": "success", "id": doc_ref[1].id}
    except Exception as e:
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/assignments/list")
async def list_assignments(teacher_id: str):
    if db is None:
        raise HTTPException(status_code=503, detail="Firebase not initialized")
    try:
        # Get teacher branch
        teacher_doc = db.collection("users").document(teacher_id).get()
        branch = teacher_doc.to_dict().get("branch") if teacher_doc.exists else "General"
        
        # Filter by branch
        assignments_ref = db.collection("assignments").where("branch", "==", branch).stream()
        results = []
        for doc in assignments_ref:
            data = doc.to_dict()
            data["id"] = doc.id
            results.append(data)
        return results
    except Exception as e:
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/attendance/record")
async def record_attendance(request: AttendanceRecordRequest):
    if db is None:
        raise HTTPException(status_code=503, detail="Firebase not initialized")
    try:
        # logic to update student's attendanceRecord and recalculate percentage
        pass
    except Exception as e:
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/gate-pass/list")
async def list_gate_passes(teacher_id: str):
    if db is None:
        raise HTTPException(status_code=503, detail="Firebase not initialized")
    try:
        teacher_doc = db.collection("users").document(teacher_id).get()
        branch = teacher_doc.to_dict().get("branch") if teacher_doc.exists else "General"
        
        passes_ref = db.collection("gate_passes").where("branch", "==", branch).stream()
        results = []
        for doc in passes_ref:
            data = doc.to_dict()
            data["id"] = doc.id
            results.append(data)
        return results
    except Exception as e:
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/gate-pass/action")
async def gate_pass_action(request: GatePassActionRequest):
    if db is None:
        raise HTTPException(status_code=503, detail="Firebase not initialized")
    try:
        pass_ref = db.collection("gate_passes").document(request.pass_id)
        pass_doc = pass_ref.get()
        
        if not pass_doc.exists:
            raise HTTPException(status_code=404, detail="Gate pass not found")
            
        pass_ref.update({
            "status": request.status,
            "processedAt": firestore.SERVER_TIMESTAMP
        })
        
        # Notify via RTDB for guard logs
        try:
            rtdb.reference(f"gate_logs/{request.pass_id}").set({
                "status": request.status,
                "timestamp": firestore.SERVER_TIMESTAMP
            })
        except: pass
        
        return {"status": "success"}
    except Exception as e:
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/bus/tracking")
async def get_bus_location():
    try:
        coords = rtdb.reference("bus_location").get()
        return coords
    except Exception as e:
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

# --- New Endpoints for Advanced Features ---

@app.get("/timetable/{day_division}")
async def get_timetable(day_division: str):
    if db is None:
        raise HTTPException(status_code=503, detail="Firebase not initialized")
    try:
        doc = db.collection("timetable").document(day_division).get()
        if doc.exists:
            return doc.to_dict()
        return {"day_division": day_division, "schedule": []}
    except Exception as e:
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/timetable/update")
async def update_timetable(request: TimetableUpdate):
    if db is None:
        raise HTTPException(status_code=503, detail="Firebase not initialized")
    try:
        db.collection("timetable").document(request.day_division).set({
            "day_division": request.day_division,
            "schedule": [slot.dict() for slot in request.schedule],
            "lastUpdated": firestore.SERVER_TIMESTAMP
        })
        return {"status": "success"}
    except Exception as e:
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/attendance/students/{division}")
async def get_students_by_division(division: str):
    if db is None:
        raise HTTPException(status_code=503, detail="Firebase not initialized")
    try:
        students_ref = db.collection("users").where("role", "==", "student").where("division", "==", division).stream()
        results = []
        for doc in students_ref:
            data = doc.to_dict()
            results.append({
                "uid": doc.id,
                "full_name": data.get("full_name"),
                "email": data.get("email"),
                "division": data.get("division")
            })
        return results
    except Exception as e:
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/attendance/submit")
async def submit_attendance(request: AttendanceLogRequest):
    if db is None:
        raise HTTPException(status_code=503, detail="Firebase not initialized")
    try:
        log_ref = db.collection("attendance_logs").add({
            "classId": request.classId,
            "division": request.division,
            "subject": request.subject,
            "presentStudents": request.presentStudents,
            "date": firestore.SERVER_TIMESTAMP
        })
        return {"status": "success", "id": log_ref[1].id}
    except Exception as e:
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/career/list")
async def list_career_events():
    if db is None:
        return [
            {
                "id": "1",
                "type": "Hackathon",
                "title": "Smart Campus Hackathon 2026",
                "content": "Join us for a 24-hour hackathon focused on campus solutions.",
                "postedBy": "Teacher Smith",
                "imageUrl": "https://images.unsplash.com/photo-1504384308090-c894fdcc538d",
                "links": ["https://hackathon.example.com"]
            }
        ]
    try:
        events_ref = db.collection("career_hub").order_by("createdAt", direction=firestore.Query.DESCENDING).stream()
        results = []
        for doc in events_ref:
            data = doc.to_dict()
            data["id"] = doc.id
            results.append(data)
        return results
    except Exception as e:
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/career/post")
async def post_career_event(request: CareerEventRequest):
    if db is None:
        raise HTTPException(status_code=503, detail="Firebase not initialized")
    try:
        doc_ref = db.collection("career_hub").add({
            **request.dict(),
            "createdAt": firestore.SERVER_TIMESTAMP
        })
        return {"status": "success", "id": doc_ref[1].id}
    except Exception as e:
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
