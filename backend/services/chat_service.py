from fastapi import HTTPException

from backend.database import get_connection
from backend.schemas import ConversationCreate, MessageCreate


def _conversation_from_row(row):
    return dict(row) if row else None


def _message_from_row(row):
    return dict(row) if row else None


def create_conversation(data: ConversationCreate):
    with get_connection() as conn:
        cursor = conn.execute(
            """
            INSERT INTO conversations
                (customer_name, subject, status, priority)
            VALUES (?, ?, ?, ?)
            """,
            (
                data.customer_name.strip(),
                data.subject.strip(),
                data.status,
                data.priority,
            ),
        )

        row = conn.execute(
            """
            SELECT *
            FROM conversations
            WHERE id = ?
            """,
            (cursor.lastrowid,),
        ).fetchone()

    return _conversation_from_row(row)


def list_conversations():
    with get_connection() as conn:
        rows = conn.execute(
            """
            SELECT *
            FROM conversations
            ORDER BY updated_at DESC, id DESC
            """
        ).fetchall()

    return [_conversation_from_row(row) for row in rows]


def get_conversation(conversation_id: int):
    with get_connection() as conn:
        conversation = conn.execute(
            """
            SELECT *
            FROM conversations
            WHERE id = ?
            """,
            (conversation_id,),
        ).fetchone()

        if conversation is None:
            raise HTTPException(
                status_code=404,
                detail="Conversation not found",
            )

        messages = conn.execute(
            """
            SELECT *
            FROM messages
            WHERE conversation_id = ?
            ORDER BY created_at ASC, id ASC
            """,
            (conversation_id,),
        ).fetchall()

    result = _conversation_from_row(conversation)

    result["messages"] = [
        _message_from_row(row)
        for row in messages
    ]

    return result


def add_message(
    conversation_id: int,
    data: MessageCreate,
):
    with get_connection() as conn:
        exists = conn.execute(
            """
            SELECT id
            FROM conversations
            WHERE id = ?
            """,
            (conversation_id,),
        ).fetchone()

        if exists is None:
            raise HTTPException(
                status_code=404,
                detail="Conversation not found",
            )

        cursor = conn.execute(
            """
            INSERT INTO messages
                (conversation_id, sender, message)
            VALUES (?, ?, ?)
            """,
            (
                conversation_id,
                data.sender.strip(),
                data.message.strip(),
            ),
        )

        conn.execute(
            """
            UPDATE conversations
            SET updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
            """,
            (conversation_id,),
        )

        row = conn.execute(
            """
            SELECT *
            FROM messages
            WHERE id = ?
            """,
            (cursor.lastrowid,),
        ).fetchone()

    return _message_from_row(row)


def update_status(
    conversation_id: int,
    status: str,
):
    return _update_conversation_field(
        conversation_id,
        "status",
        status,
    )


def update_priority(
    conversation_id: int,
    priority: str,
):
    return _update_conversation_field(
        conversation_id,
        "priority",
        priority,
    )


def _update_conversation_field(
    conversation_id: int,
    field: str,
    value: str,
):
    allowed_fields = {
        "status",
        "priority",
    }

    if field not in allowed_fields:
        raise ValueError(
            "Invalid conversation field"
        )

    with get_connection() as conn:
        exists = conn.execute(
            """
            SELECT id
            FROM conversations
            WHERE id = ?
            """,
            (conversation_id,),
        ).fetchone()

        if exists is None:
            raise HTTPException(
                status_code=404,
                detail="Conversation not found",
            )

        # field comes exclusively from the allow-list.
        # value remains parameterized.
        conn.execute(
            f"""
            UPDATE conversations
            SET {field} = ?,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
            """,
            (
                value,
                conversation_id,
            ),
        )

        row = conn.execute(
            """
            SELECT *
            FROM conversations
            WHERE id = ?
            """,
            (conversation_id,),
        ).fetchone()

    return _conversation_from_row(row)