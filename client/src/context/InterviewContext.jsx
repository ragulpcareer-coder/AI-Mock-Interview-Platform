import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import {
  createDemoInterview,
  getDemoHistory,
  getDemoInterviewById,
  submitDemoInterviewAnswer,
  submitDemoInterviewFollowUp,
  endDemoInterview,
} from "../data/demo.js";
import { useAuth } from "./AuthContext.jsx";
import {
  createInterview,
  getInterview,
  listInterviews,
  submitInterviewAnswer,
  submitInterviewFollowUp,
  endInterview as endRealInterview,
} from "../services/interviewService.js";

const InterviewContext = createContext(null);

function upsertInterview(previous, interview) {
  if (!interview) {
    return previous;
  }

  const exists = previous.some((item) => item.id === interview.id);

  if (!exists) {
    return [interview, ...previous];
  }

  return previous.map((item) => (item.id === interview.id ? interview : item));
}

export function InterviewProvider({ children }) {
  const { user, isDemoSession } = useAuth();
  const [history, setHistory] = useState([]);
  const [currentInterview, setCurrentInterview] = useState(null);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const historyRef = useRef(history);
  const currentInterviewRef = useRef(currentInterview);

  useEffect(() => {
    historyRef.current = history;
  }, [history]);

  useEffect(() => {
    currentInterviewRef.current = currentInterview;
  }, [currentInterview]);

  const loadHistory = useCallback(async () => {
    if (!user) {
      setHistory([]);
      return;
    }

    if (isDemoSession) {
      setHistory(getDemoHistory());
      return;
    }

    setLoadingHistory(true);
    try {
      const data = await listInterviews();
      setHistory(data.interviews || []);
    } catch (_error) {
      setHistory([]);
    } finally {
      setLoadingHistory(false);
    }
  }, [isDemoSession, user]);

  useEffect(() => {
    if (!user) {
      setHistory([]);
      setCurrentInterview(null);
      return;
    }

    loadHistory();
  }, [loadHistory, user]);

  const startInterview = useCallback(async (config) => {
    if (isDemoSession) {
      const interview = createDemoInterview(config, user);
      setCurrentInterview(interview);
      setHistory((previous) => upsertInterview(previous, interview));
      return interview;
    }

    const data = await createInterview(config);
    setCurrentInterview(data.interview);
    setHistory((previous) => upsertInterview(previous, data.interview));
    return data.interview;
  }, [isDemoSession, user]);

  const loadInterview = useCallback(async (id) => {
    if (currentInterviewRef.current?.id === id) {
      return currentInterviewRef.current;
    }

    const cached = historyRef.current.find((item) => item.id === id) || null;
    setCurrentInterview(cached);

    if (isDemoSession) {
      const demoInterview = getDemoInterviewById(id) || cached;
      setCurrentInterview(demoInterview);
      return demoInterview;
    }

    const data = await getInterview(id);
    setCurrentInterview(data.interview);
    setHistory((previous) => upsertInterview(previous, data.interview));
    return data.interview;
  }, [isDemoSession]);

  const answerQuestion = useCallback(async (id, payload) => {
    if (isDemoSession) {
      const data = submitDemoInterviewAnswer(id, payload.questionIndex, payload.answer);
      setCurrentInterview(data.interview);
      setHistory((previous) => upsertInterview(previous, data.interview));
      return data;
    }

    const data = await submitInterviewAnswer(id, payload);
    setCurrentInterview(data.interview);
    setHistory((previous) => upsertInterview(previous, data.interview));
    return data;
  }, [isDemoSession]);

  const answerFollowUp = useCallback(async (id, payload) => {
    if (isDemoSession) {
      const data = submitDemoInterviewFollowUp(id, payload.questionIndex, payload.answer);
      setCurrentInterview(data.interview);
      setHistory((previous) => upsertInterview(previous, data.interview));
      return data;
    }

    const data = await submitInterviewFollowUp(id, payload);
    setCurrentInterview(data.interview);
    setHistory((previous) => upsertInterview(previous, data.interview));
    return data;
  }, [isDemoSession]);

  const endInterview = useCallback(async (id) => {
    if (isDemoSession) {
      const data = endDemoInterview(id);
      setCurrentInterview(data.interview);
      setHistory((previous) => upsertInterview(previous, data.interview));
      return data;
    }

    const data = await endRealInterview(id);
    setCurrentInterview(data.interview);
    setHistory((previous) => upsertInterview(previous, data.interview));
    return data;
  }, [isDemoSession]);

  const value = useMemo(
    () => ({
      history,
      currentInterview,
      loadingHistory,
      loadHistory,
      loadInterview,
      startInterview,
      answerQuestion,
      answerFollowUp,
      endInterview,
    }),
    [currentInterview, history, loadingHistory, loadHistory, loadInterview, startInterview, answerQuestion, answerFollowUp, endInterview],
  );

  return <InterviewContext.Provider value={value}>{children}</InterviewContext.Provider>;
}

export function useInterview() {
  const context = useContext(InterviewContext);

  if (!context) {
    throw new Error("useInterview must be used within InterviewProvider.");
  }

  return context;
}
