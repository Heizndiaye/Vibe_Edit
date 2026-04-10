from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlmodel import Session
from anthropic import Anthropic
from dotenv import load_dotenv
from database import engine
from models import Edit
from datetime import datetime
import os
import json

load_dotenv()

router = APIRouter(prefix="/analyze", tags=["analyze"])

client = Anthropic(api_key=os.getenv("ANTHROPIC_API_KEY"))


class AnalyzeRequest(BaseModel):
    transcript: str
    command: str
    project_id: int


def get_session():
    with Session(engine) as session:
        yield session


@router.post("/")
def analyze(request: AnalyzeRequest, session: Session = Depends(get_session)):
    prompt = f"""You are a professional video editor AI.

The user has this video transcript:
{request.transcript}

Their editing command is:
{request.command}

Return ONLY valid JSON with exactly these fields:
{{
  "mood": "string describing the overall mood",
  "pace": "slow/medium/fast",
  "music_suggestion": "string describing music style",
  "cuts": [
    {{
      "timestamp": "00:00",
      "action": "cut/keep/highlight",
      "reason": "why this decision"
    }}
  ],
  "step_log": [
    "step 1 description",
    "step 2 description"
  ]
}}

No explanation. No markdown. Only the JSON object."""

    message = client.messages.create(
        model="claude-opus-4-6",
        max_tokens=1024,
        messages=[
            {"role": "user", "content": prompt}
        ]
    )

    raw = message.content[0].text

    try:
        result = json.loads(raw)
    except json.JSONDecodeError:
        raise HTTPException(status_code=500, detail="Claude returned invalid JSON")

    edit = Edit(
        project_id=request.project_id,
        command=request.command,
        result=raw,
        created_at=datetime.now().isoformat()
    )
    session.add(edit)
    session.commit()

    return result