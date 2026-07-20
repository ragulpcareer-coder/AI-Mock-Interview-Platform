export function extractJsonFromText(text = "") {
  if (typeof text !== "string") {
    return {};
  }

  // Strip markdown code fences: ```json ... ``` or ``` ... ```
  const stripped = text.replace(/^```(?:json)?\s*/i, "").replace(/\s*```\s*$/i, "");
  const trimmed = stripped.trim();

  if (!trimmed) {
    return {};
  }

  try {
    return JSON.parse(trimmed);
  } catch (_error) {
    const match = trimmed.match(/[[{][\s\S]*[\]}]/);
    if (!match) {
      return {};
    }

    try {
      return JSON.parse(match[0]);
    } catch (error) {
      console.error("Failed to parse JSON response:", error.message);
      return {};
    }
  }
}

export function getTextFromResponse(response) {
  if (!response) {
    return "";
  }

  if (typeof response?.choices?.[0]?.message?.content === "string") {
    return response.choices[0].message.content.trim();
  }

  if (Array.isArray(response?.choices?.[0]?.message?.content)) {
    return response.choices[0].message.content
      .map((part) => {
        if (typeof part === "string") {
          return part;
        }

        if (part?.type === "text" && typeof part.text === "string") {
          return part.text;
        }

        return "";
      })
      .join("\n")
      .trim();
  }

  return "";
}
