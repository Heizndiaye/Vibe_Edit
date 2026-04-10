from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlmodel import Session, select
from database import engine
from models import Project
from datetime import datetime

router = APIRouter(tags=["projects"])


class ProjectCreate(BaseModel):
    title: str
    transcript: str


def get_session():
    with Session(engine) as session:
        yield session


@router.post("/")
def create_project(data: ProjectCreate, session: Session = Depends(get_session)):
    project = Project(
        title=data.title,
        transcript=data.transcript,
        created_at=datetime.now().isoformat()
    )
    session.add(project)
    session.commit()
    session.refresh(project)
    return project

@router.get("/")
def get_projects(session: Session = Depends(get_session)):
    projects = session.exec(select(Project)).all()
    return projects

@router.get("/{project_id}")
def get_project(project_id: int, session: Session = Depends(get_session)):
    project = session.get(Project, project_id)
    if project is None:
        raise HTTPException(status_code=404, detail="Project not found")
    return project