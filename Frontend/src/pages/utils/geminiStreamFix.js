// ✅ src/utils/geminiStreamFix.js
export async function askGemini(messages) {
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();

  try {
    const res = await fetch("http://localhost:5000/api/mock-interview/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages }),
    });

    if (!res.ok) throw new Error(`❌ Gemini request failed: ${res.statusText}`);

    const stream = new ReadableStream({
      async start(controller) {
        const reader = res.body.getReader();
        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            const chunk = decoder.decode(value);
            controller.enqueue(encoder.encode(chunk));
          }
        } catch (err) {
          console.error("Stream error:", err);
          controller.error(err);
        } finally {
          controller.close();
        }
      },
    });

    return stream;
  } catch (error) {
    console.error("Error in askGemini:", error);
    throw error;
  }
}
