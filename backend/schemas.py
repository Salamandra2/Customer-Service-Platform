from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


Status = Literal[
    "open",
    "in_progress",
    "waiting_customer",
    "transferred",
    "resolved",
    "closed",
]

Priority = Literal[
    "low",
    "normal",
    "high",
    "urgent",
]


class ConversationCreate(BaseModel):
    customer_name: str = Field(
        ...,
        min_length=1,
        max_length=120,
    )

    subject: str = Field(
        ...,
        min_length=1,
        max_length=200,
    )

    status: Status = "open"
    priority: Priority = "normal"


class MessageCreate(BaseModel):
    sender: str = Field(
        ...,
        min_length=1,
        max_length=50,
    )

    message: str = Field(
        ...,
        min_length=1,
        max_length=5000,
    )


class StatusUpdate(BaseModel):
    status: Status


class PriorityUpdate(BaseModel):
    priority: Priority


class Message(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    conversation_id: int
    sender: str
    message: str
    created_at: datetime


class Conversation(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    customer_name: str
    subject: str
    status: Status
    priority: Priority
    created_at: datetime
    updated_at: datetime


class ConversationDetail(Conversation):
    messages: list[Message]