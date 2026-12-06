const state = {
    conversations: [],
    selectedConversationId: null,
};


const elements = {

    sidebar:
        document.querySelector("#sidebar"),

    conversationList:
        document.querySelector("#conversationList"),

    newConversationButton:
        document.querySelector("#newConversationButton"),

    openSidebar:
        document.querySelector("#openSidebar"),

    closeSidebar:
        document.querySelector("#closeSidebar"),

    customerName:
        document.querySelector("#customerName"),

    customerSubject:
        document.querySelector("#conversationSubject"),

    customerAvatar:
        document.querySelector("#customerAvatar"),

    conversationControls:
        document.querySelector("#conversationControls"),

    statusSelect:
        document.querySelector("#statusSelect"),

    prioritySelect:
        document.querySelector("#prioritySelect"),

    messages:
        document.querySelector("#messages"),

    messageForm:
        document.querySelector("#messageForm"),

    messageInput:
        document.querySelector("#messageInput"),

    sendButton:
        document.querySelector("#sendButton"),

    modal:
        document.querySelector("#newConversationModal"),

    closeModal:
        document.querySelector("#closeModal"),

    cancelModal:
        document.querySelector("#cancelModal"),

    newConversationForm:
        document.querySelector("#newConversationForm"),

    customerNameInput:
        document.querySelector("#customerNameInput"),

    subjectInput:
        document.querySelector("#subjectInput"),

    priorityInput:
        document.querySelector("#priorityInput"),
};


const statusLabels = {

    open:
        "Open",

    in_progress:
        "In progress",

    waiting_customer:
        "Waiting for customer",

    transferred:
        "Transferred",

    resolved:
        "Resolved",

    closed:
        "Closed",
};


const priorityLabels = {

    low:
        "Low",

    normal:
        "Normal",

    high:
        "High",

    urgent:
        "Urgent",
};


/* API */

async function api(
    path,
    options = {}
) {

    const response = await fetch(
        path,
        {
            headers: {
                "Content-Type":
                    "application/json",

                ...(options.headers || {}),
            },

            ...options,
        }
    );


    if (!response.ok) {

        let detail =
            "Unable to complete the operation.";


        try {

            const data =
                await response.json();


            if (data.detail) {

                detail =
                    Array.isArray(data.detail)

                        ? data.detail[0]?.msg

                        : data.detail;
            }

        } catch (_) {
            // Ignore JSON parsing errors.
        }


        throw new Error(detail);
    }


    if (response.status === 204) {
        return null;
    }


    return response.json();
}


/* LOAD CONVERSATIONS */

async function loadConversations(
    selectFirst = true
) {

    state.conversations =
        await api(
            "/api/conversations"
        );


    renderConversationList();


    if (
        state.conversations.length === 0
    ) {

        clearChat();

        return;
    }


    const currentExists =
        state.conversations.some(
            (item) =>
                item.id ===
                state.selectedConversationId
        );


    if (
        selectFirst &&
        (
            !currentExists ||
            state.selectedConversationId === null
        )
    ) {

        await selectConversation(
            state.conversations[0].id
        );
    }
}


/* CONVERSATION LIST */

function renderConversationList() {

    elements.conversationList.innerHTML = "";


    if (
        state.conversations.length === 0
    ) {

        elements.conversationList.innerHTML =
            `
            <div class="empty-state">
                No conversations yet.
            </div>
            `;

        return;
    }


    state.conversations.forEach(
        (conversation) => {

            const button =
                document.createElement(
                    "button"
                );


            button.className =
                `
                conversation-item
                priority-${conversation.priority}
                ${
                    conversation.id ===
                    state.selectedConversationId
                        ? "active"
                        : ""
                }
                `;


            button.type = "button";


            button.innerHTML =
                `
                <strong>
                    ${escapeHtml(
                        conversation.customer_name
                    )}
                </strong>

                <p>
                    ${escapeHtml(
                        conversation.subject
                    )}
                </p>

                <div class="item-meta">

                    <span>
                        ${
                            statusLabels[
                                conversation.status
                            ]
                        }
                    </span>

                    <span>

                        <i class="priority-dot"></i>

                        ${
                            priorityLabels[
                                conversation.priority
                            ]
                        }

                    </span>

                </div>
                `;


            button.addEventListener(
                "click",
                () =>
                    selectConversation(
                        conversation.id
                    )
            );


            elements.conversationList.appendChild(
                button
            );
        }
    );
}


/* SELECT CONVERSATION */

async function selectConversation(id) {

    const conversation =
        await api(
            `/api/conversations/${id}`
        );


    state.selectedConversationId =
        conversation.id;


    renderConversationList();


    renderConversation(
        conversation
    );


    closeSidebar();
}


/* RENDER CONVERSATION */

function renderConversation(
    conversation
) {

    elements.customerName.textContent =
        conversation.customer_name;


    elements.customerSubject.textContent =
        conversation.subject;


    elements.customerAvatar.textContent =
        conversation.customer_name
            .trim()
            .charAt(0)
            .toUpperCase() || "?";


    elements.statusSelect.value =
        conversation.status;


    elements.prioritySelect.value =
        conversation.priority;


    elements.conversationControls.hidden =
        false;


    elements.messageForm.hidden =
        false;


    elements.messages.innerHTML =
        "";


    if (
        conversation.messages.length === 0
    ) {

        elements.messages.innerHTML =
            `
            <div class="welcome-state">

                <div class="welcome-icon">
                    👋
                </div>

                <h3>
                    Conversation started
                </h3>

                <p>
                    Send the first message
                    to this customer.
                </p>

            </div>
            `;

        return;
    }


    conversation.messages.forEach(
        (message) => {

            const row =
                document.createElement(
                    "div"
                );


            const isAgent =
                message.sender === "agent";


            row.className =
                `
                message-row
                ${
                    isAgent
                        ? "agent"
                        : "customer"
                }
                `;


            const time =
                new Date(
                    `${message.created_at.replace(
                        " ",
                        "T"
                    )}Z`
                ).toLocaleString(
                    [],
                    {
                        hour:
                            "2-digit",

                        minute:
                            "2-digit",
                    }
                );


            row.innerHTML =
                `
                <div class="message-bubble">

                    ${escapeHtml(
                        message.message
                    )}

                    <div class="message-meta">

                        ${
                            isAgent
                                ? "Agent"
                                : "Customer"
                        }

                        ·

                        ${time}

                    </div>

                </div>
                `;


            elements.messages.appendChild(
                row
            );
        }
    );


    elements.messages.scrollTop =
        elements.messages.scrollHeight;
}


/* CLEAR CHAT */

function clearChat() {

    state.selectedConversationId =
        null;


    elements.customerName.textContent =
        "Select a conversation";


    elements.customerSubject.textContent =
        "No conversation selected";


    elements.customerAvatar.textContent =
        "?";


    elements.conversationControls.hidden =
        true;


    elements.messageForm.hidden =
        true;


    elements.messages.innerHTML =
        `
        <div class="welcome-state">

            <div class="welcome-icon">
                💬
            </div>

            <h3>
                Support center
            </h3>

            <p>
                Select a conversation or
                create a new one to get started.
            </p>

        </div>
        `;
}


/* CREATE CONVERSATION */

async function createConversation(
    event
) {

    event.preventDefault();


    const data = {

        customer_name:
            elements.customerNameInput
                .value
                .trim(),

        subject:
            elements.subjectInput
                .value
                .trim(),

        priority:
            elements.priorityInput
                .value,
    };


    try {

        const conversation =
            await api(
                "/api/conversations",
                {
                    method:
                        "POST",

                    body:
                        JSON.stringify(
                            data
                        ),
                }
            );


        closeModal();


        state.selectedConversationId =
            conversation.id;


        await loadConversations(
            false
        );


        await selectConversation(
            conversation.id
        );


        elements.newConversationForm.reset();

    } catch (error) {

        alert(
            error.message
        );
    }
}


/* SEND MESSAGE */

async function sendMessage(
    event
) {

    event.preventDefault();


    const message =
        elements.messageInput.value.trim();


    if (
        !message ||
        !state.selectedConversationId
    ) {
        return;
    }


    elements.sendButton.disabled =
        true;


    try {

        await api(
            `/api/conversations/${state.selectedConversationId}/messages`,
            {
                method:
                    "POST",

                body:
                    JSON.stringify(
                        {
                            sender:
                                "agent",

                            message:
                                message,
                        }
                    ),
            }
        );


        elements.messageInput.value =
            "";


        await selectConversation(
            state.selectedConversationId
        );


        await loadConversations(
            false
        );

    } catch (error) {

        alert(
            error.message
        );

    } finally {

        elements.sendButton.disabled =
            false;

        elements.messageInput.focus();
    }
}


/* UPDATE STATUS */

async function updateStatus() {

    if (
        !state.selectedConversationId
    ) {
        return;
    }


    try {

        await api(
            `/api/conversations/${state.selectedConversationId}/status`,
            {
                method:
                    "PATCH",

                body:
                    JSON.stringify(
                        {
                            status:
                                elements
                                    .statusSelect
                                    .value,
                        }
                    ),
            }
        );


        await loadConversations(
            false
        );


        await selectConversation(
            state.selectedConversationId
        );

    } catch (error) {

        alert(
            error.message
        );
    }
}


/* UPDATE PRIORITY */

async function updatePriority() {

    if (
        !state.selectedConversationId
    ) {
        return;
    }


    try {

        await api(
            `/api/conversations/${state.selectedConversationId}/priority`,
            {
                method:
                    "PATCH",

                body:
                    JSON.stringify(
                        {
                            priority:
                                elements
                                    .prioritySelect
                                    .value,
                        }
                    ),
            }
        );


        await loadConversations(
            false
        );


        await selectConversation(
            state.selectedConversationId
        );

    } catch (error) {

        alert(
            error.message
        );
    }
}


/* MODAL */

function openModal() {

    elements.modal.hidden =
        false;


    elements.customerNameInput.focus();
}


function closeModal() {

    elements.modal.hidden =
        true;
}


/* MOBILE SIDEBAR */

function openSidebar() {

    elements.sidebar.classList.add(
        "open"
    );
}


function closeSidebar() {

    elements.sidebar.classList.remove(
        "open"
    );
}


/* SECURITY */

function escapeHtml(value) {

    return String(value)

        .replaceAll(
            "&",
            "&amp;"
        )

        .replaceAll(
            "<",
            "&lt;"
        )

        .replaceAll(
            ">",
            "&gt;"
        )

        .replaceAll(
            '"',
            "&quot;"
        )

        .replaceAll(
            "'",
            "&#039;"
        );
}


/* EVENTS */

elements.newConversationButton
    .addEventListener(
        "click",
        openModal
    );


elements.closeModal
    .addEventListener(
        "click",
        closeModal
    );


elements.cancelModal
    .addEventListener(
        "click",
        closeModal
    );


elements.newConversationForm
    .addEventListener(
        "submit",
        createConversation
    );


elements.messageForm
    .addEventListener(
        "submit",
        sendMessage
    );


elements.statusSelect
    .addEventListener(
        "change",
        updateStatus
    );


elements.prioritySelect
    .addEventListener(
        "change",
        updatePriority
    );


elements.openSidebar
    .addEventListener(
        "click",
        openSidebar
    );


elements.closeSidebar
    .addEventListener(
        "click",
        closeSidebar
    );


elements.modal
    .addEventListener(
        "click",
        (event) => {

            if (
                event.target ===
                elements.modal
            ) {

                closeModal();
            }
        }
    );


elements.messageInput
    .addEventListener(
        "keydown",
        (event) => {

            if (
                event.key === "Enter" &&
                !event.shiftKey
            ) {

                event.preventDefault();

                elements.messageForm
                    .requestSubmit();
            }
        }
    );


/* INITIALIZATION */

loadConversations()
    .catch(
        (error) => {

            elements.conversationList.innerHTML =
                `
                <div class="empty-state">

                    Error loading:

                    ${escapeHtml(
                        error.message
                    )}

                </div>
                `;
        }
    );