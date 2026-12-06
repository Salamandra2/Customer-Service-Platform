from fastapi import APIRouter

from backend.schemas import (
    Conversation,
    ConversationCreate,
    ConversationDetail,
    Message,
    MessageCreate,
    PriorityUpdate,
    StatusUpdate,
)

from backend.services import chat_service


router = APIRouter(
    prefix="/api/conversations",
    tags=["conversations"],
)


@router.post(
    "",
    response_model=Conversation,
    status_code=201,
)
def create_conversation(
    data: ConversationCreate,
):
    return chat_service.create_conversation(data)


@router.get(
    "",
    response_model=list[Conversation],
)
def list_conversations():
    return chat_service.list_conversations()


@router.get(
    "/{conversation_id}",
    response_model=ConversationDetail,
)
def get_conversation(
    conversation_id: int,
):
    return chat_service.get_conversation(
        conversation_id
    )


@router.post(
    "/{conversation_id}/messages",
    response_model=Message,
    status_code=201,
)
def add_message(
    conversation_id: int,
    data: MessageCreate,
):
    return chat_service.add_message(
        conversation_id,
        data,
    )


@router.patch(
    "/{conversation_id}/status",
    response_model=Conversation,
)
def update_status(
    conversation_id: int,
    data: StatusUpdate,
):
    return chat_service.update_status(
        conversation_id,
        data.status,
    )


@router.patch(
    "/{conversation_id}/priority",
    response_model=Conversation,
)
def update_priority(
    conversation_id: int,
    data: PriorityUpdate,
):
    return chat_service.update_priority(
        conversation_id,
        data.priority,
    )