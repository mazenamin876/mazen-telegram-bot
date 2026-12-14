// غلاف صغير حول Telegram Bot API.
// كل النداءات بترجع النتيجة أو بترمي خطأ بالمحتوى اللي تليجرام رجّعه.

export function telegram(env) {
  const token = env.TELEGRAM_TOKEN;
  if (!token) throw new Error("TELEGRAM_TOKEN مش موجود في إعدادات الـ Worker");

  const url = (method) => `https://api.telegram.org/bot${token}/${method}`;

  async function call(method, payload) {
    const res = await fetch(url(method), {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    let data = null;
    try {
      data = await res.json();
    } catch {
      data = null;
    }
    if (!data || !data.ok) {
      const desc = data?.description || `HTTP ${res.status}`;
      throw new Error(`telegram ${method}: ${desc}`);
    }
    return data.result;
  }

  return {
    call,
    sendMessage: (chatId, text, extra = {}) =>
      call("sendMessage", {
        chat_id: chatId,
        text,
        parse_mode: "HTML",
        link_preview_options: { is_disabled: true },
        ...extra,
      }),
    editMessageText: (chatId, messageId, text, extra = {}) =>
      call("editMessageText", {
        chat_id: chatId,
        message_id: messageId,
        text,
        parse_mode: "HTML",
        link_preview_options: { is_disabled: true },
        ...extra,
      }),
    answerCallbackQuery: (id, text) =>
      call("answerCallbackQuery", text ? { callback_query_id: id, text } : { callback_query_id: id }),
    getFile: (fileId) => call("getFile", { file_id: fileId }),
    setWebhook: (target, secret) =>
      call("setWebhook", {
        url: target,
        allowed_updates: ["message", "callback_query"],
        drop_pending_updates: true,
        ...(secret ? { secret_token: secret } : {}),
      }),
    setChatMenuButton: (appUrl) =>
      call("setChatMenuButton", {
        menu_button: { type: "web_app", text: "العب 🎮", web_app: { url: appUrl } },
      }),
    fileUrl: (filePath) => `https://api.telegram.org/file/bot${token}/${filePath}`,
  };
}
