import zlib from "node:zlib";

function decodeAscii85(input) {
  const data = input.replace(/\s+/g, "").replace(/~>/g, "");
  const out = [];
  let group = [];

  for (const char of data) {
    if (char === "z" && group.length === 0) {
      out.push(0, 0, 0, 0);
      continue;
    }

    const code = char.charCodeAt(0);
    if (code < 33 || code > 117) {
      continue;
    }

    group.push(code - 33);
    if (group.length === 5) {
      let value = 0;
      for (const item of group) {
        value = value * 85 + item;
      }
      out.push((value >>> 24) & 255, (value >>> 16) & 255, (value >>> 8) & 255, value & 255);
      group = [];
    }
  }

  if (group.length > 0) {
    const padding = 5 - group.length;
    while (group.length < 5) {
      group.push(84);
    }
    let value = 0;
    for (const item of group) {
      value = value * 85 + item;
    }
    const bytes = [(value >>> 24) & 255, (value >>> 16) & 255, (value >>> 8) & 255, value & 255];
    out.push(...bytes.slice(0, 4 - padding));
  }

  return Buffer.from(out);
}

function extractLiteralStrings(content) {
  return [...content.matchAll(/\((?:\\.|[^\\()])*\)/g)].map((match) =>
    match[0]
      .slice(1, -1)
      .replace(/\\\(/g, "(")
      .replace(/\\\)/g, ")")
      .replace(/\\n/g, "\n")
      .replace(/\\r/g, "\r")
      .replace(/\\t/g, "\t")
      .replace(/\\\\/g, "\\"),
  );
}

function decodePdfHexString(value) {
  const cleaned = value.replace(/\s+/g, "");
  const padded = cleaned.length % 2 === 0 ? cleaned : `${cleaned}0`;
  const bytes = [];

  for (let index = 0; index < padded.length; index += 2) {
    bytes.push(Number.parseInt(padded.slice(index, index + 2), 16));
  }

  return Buffer.from(bytes).toString("latin1");
}

function extractHexStrings(content) {
  return [...content.matchAll(/<([0-9A-Fa-f\s]+)>/g)].map((match) =>
    decodePdfHexString(match[1]),
  );
}

function extractTextOperatorStrings(content) {
  const collected = [];
  const tjMatches = [...content.matchAll(/\[(.*?)\]\s*TJ/gs)];

  for (const match of tjMatches) {
    const segment = match[1];
    const literals = extractLiteralStrings(segment);
    const hex = extractHexStrings(segment);
    if (literals.length || hex.length) {
      collected.push([...literals, ...hex].join(" "));
    }
  }

  return collected;
}

function normalizeExtractedText(chunks) {
  return chunks
    .join("\n")
    .replace(/[^\S\r\n]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function extractPdfTextFromBase64(contentBase64) {
  const raw = Buffer.from(contentBase64, "base64").toString("latin1");
  const streamMatches = [...raw.matchAll(/<<(.*?)>>\s*stream\r?\n([\s\S]*?)endstream/g)];
  const extracted = [];

  for (const [, dict, streamBody] of streamMatches) {
    let buffer = Buffer.from(streamBody, "latin1");

    try {
      if (dict.includes("/ASCII85Decode")) {
        buffer = decodeAscii85(streamBody);
      }

      if (dict.includes("/FlateDecode")) {
        buffer = zlib.inflateSync(buffer);
      }

      const content = buffer.toString("latin1");
      const strings = [
        ...extractLiteralStrings(content),
        ...extractHexStrings(content),
        ...extractTextOperatorStrings(content),
      ];
      if (strings.length) {
        extracted.push(strings.join("\n"));
      }
    } catch (_error) {
      // Ignore undecodable streams and continue with the rest.
    }
  }

  const fallbackStrings = [
    ...extractLiteralStrings(raw),
    ...extractHexStrings(raw),
    ...extractTextOperatorStrings(raw),
  ];
  const combined = normalizeExtractedText([
    ...extracted,
    fallbackStrings.join("\n"),
  ]);

  return combined;
}
