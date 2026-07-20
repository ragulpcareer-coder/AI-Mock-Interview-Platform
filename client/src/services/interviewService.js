import api from "./api.js";

export async function createInterview(payload) {
  try {
    const { data } = await api.post("/interviews", payload);
    return data;
  } catch (error) {
    console.error("createInterview Error:", error);
    throw error;
  }
}

export async function submitInterviewAnswer(id, payload) {
  try {
    const { data } = await api.post(`/interviews/${id}/answer`, payload);
    return data;
  } catch (error) {
    console.error("submitInterviewAnswer Error:", error);
    throw error;
  }
}

export async function submitInterviewFollowUp(id, payload) {
  try {
    const { data } = await api.post(`/interviews/${id}/follow-up`, payload);
    return data;
  } catch (error) {
    console.error("submitInterviewFollowUp Error:", error);
    throw error;
  }
}

export async function getInterview(id) {
  try {
    const { data } = await api.get(`/interviews/${id}`);
    return data;
  } catch (error) {
    console.error("getInterview Error:", error);
    throw error;
  }
}

export async function listInterviews() {
  try {
    const { data } = await api.get("/interviews");
    return data;
  } catch (error) {
    console.error("listInterviews Error:", error);
    throw error;
  }
}

export async function createVoiceToken() {
  try {
    const { data } = await api.get("/interviews/voice/token");
    return data;
  } catch (error) {
    console.error("createVoiceToken Error:", error);
    throw error;
  }
}

export async function parseResumeFile(file) {
  const formData = new FormData();
  formData.append("resume", file);
  const { data } = await api.post("/resume/parse", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
}

export async function listOrgInterviews() {
  try {
    const { data } = await api.get("/interviews/org");
    return data;
  } catch (error) {
    console.error("listOrgInterviews Error:", error);
    throw error;
  }
}

export async function overrideAnswerScore(interviewId, questionIndex, payload) {
  try {
    const { data } = await api.patch(
      `/interviews/${interviewId}/questions/${questionIndex}/override`,
      payload,
    );
    return data;
  } catch (error) {
    console.error("overrideAnswerScore Error:", error);
    throw error;
  }
}

export async function fetchPublicInterview(id) {
  try {
    const { data } = await api.get(`/interviews/public/${id}`);
    return data;
  } catch (error) {
    console.error("fetchPublicInterview Error:", error);
    throw error;
  }
}

export async function endInterview(id) {
  try {
    const { data } = await api.post(`/interviews/${id}/end`);
    return data;
  } catch (error) {
    console.error("endInterview Error:", error);
    throw error;
  }
}

export async function askInterviewDoubt(id, message) {
  try {
    const { data } = await api.post(`/interviews/${id}/doubts`, { message });
    return data;
  } catch (error) {
    console.error("askInterviewDoubt Error:", error);
    throw error;
  }
}
