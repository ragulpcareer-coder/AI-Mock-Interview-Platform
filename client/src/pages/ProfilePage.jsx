import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import GlassPanel from "../components/GlassPanel.jsx";
import { useToast } from "../components/Toast.jsx";
import { normalizeRoleName, roleGroups } from "../data/roles.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useSettings } from "../context/SettingsContext.jsx";
import BadgeGrid from "../components/BadgeGrid.jsx";
import { computeGamificationStats } from "../data/gamification.js";
import { useInterview } from "../context/InterviewContext.jsx";

function maskKey(value) {
  if (!value) {
    return "No API key saved locally.";
  }

  if (value.length <= 8) {
    return "Saved locally";
  }

  return `${value.slice(0, 4)}...${value.slice(-4)}`;
}

export default function ProfilePage() {
  const navigate = useNavigate();
  const { user, logout, updateProfile } = useAuth();
  const { addToast } = useToast();
  const { settings, updateSettings } = useSettings();
  const { history } = useInterview();
  const { earnedBadges, allBadges, currentLevel, progressToNext, xp } =
    computeGamificationStats(history);
  const [profileForm, setProfileForm] = useState({
    name: user?.name || "",
    email: user?.email || "",
    preferredRole: normalizeRoleName(user?.preferredRole || "Software Engineer"),
    experienceLevel: user?.experienceLevel || "Intermediate",
  });
  const [preferenceForm, setPreferenceForm] = useState(settings);
  const [profileSaving, setProfileSaving] = useState(false);

  useEffect(() => {
    setProfileForm({
      name: user?.name || "",
      email: user?.email || "",
      preferredRole: normalizeRoleName(user?.preferredRole || "Software Engineer"),
      experienceLevel: user?.experienceLevel || "Intermediate",
    });
  }, [user]);

  useEffect(() => {
    setPreferenceForm(settings);
  }, [settings]);

  const profileDirty = useMemo(
    () =>
      profileForm.name !== (user?.name || "") ||
      profileForm.preferredRole !== normalizeRoleName(user?.preferredRole || "Software Engineer") ||
      profileForm.experienceLevel !== (user?.experienceLevel || "Intermediate"),
    [profileForm, user],
  );

  const preferenceDirty = useMemo(
    () =>
      preferenceForm.theme !== settings.theme ||
      preferenceForm.defaultInterviewMode !== settings.defaultInterviewMode ||
      preferenceForm.personalApiKey !== settings.personalApiKey,
    [preferenceForm, settings],
  );

  const handleProfileSave = async () => {
    if (!profileDirty || profileSaving) {
      return;
    }

    setProfileSaving(true);
    try {
      const data = await updateProfile({
        name: profileForm.name,
        preferredRole: profileForm.preferredRole,
        experienceLevel: profileForm.experienceLevel,
      });
      addToast(data.message || "Profile updated.", "success");
    } catch (error) {
      addToast(error.response?.data?.message || "Unable to save profile.", "error");
    } finally {
      setProfileSaving(false);
    }
  };

  const handlePreferenceSave = () => {
    updateSettings(preferenceForm);
    addToast("Preferences saved.", "success");
  };

  const updateProfileField = (key, value) => {
    setProfileForm((previous) => ({
      ...previous,
      [key]: value,
    }));
  };

  const updatePreferenceField = (key, value) => {
    setPreferenceForm((previous) => ({
      ...previous,
      [key]: value,
    }));
  };

  return (
    <div className="page-grid">
      <section className="split-grid">
        <GlassPanel>
          <div className="panel-header">
            <div>
              <span className="section-kicker">Profile</span>
              <h2>User details</h2>
            </div>
          </div>

          <div className="profile-form">
            <label htmlFor="profile-name">
              Name
              <input
                id="profile-name"
                name="name"
                value={profileForm.name}
                onChange={(event) => updateProfileField("name", event.target.value)}
              />
            </label>

            <label htmlFor="profile-email">
              Email
              <input
                id="profile-email"
                name="email"
                type="email"
                value={profileForm.email}
                readOnly
              />
            </label>

            <div className="form-grid">
              <label htmlFor="profile-role">
                Preferred role
                <select
                  id="profile-role"
                  name="preferredRole"
                  value={profileForm.preferredRole}
                  onChange={(event) =>
                    updateProfileField("preferredRole", normalizeRoleName(event.target.value))
                  }
                >
                  {roleGroups.map((group) => (
                    <optgroup key={group.label} label={group.label}>
                      {group.roles.map((role) => (
                        <option key={role.value} value={role.value}>
                          {role.value}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </label>

              <label htmlFor="profile-experience">
                Experience level
                <select
                  id="profile-experience"
                  name="experienceLevel"
                  value={profileForm.experienceLevel}
                  onChange={(event) => updateProfileField("experienceLevel", event.target.value)}
                >
                  <option>Beginner</option>
                  <option>Intermediate</option>
                  <option>Advanced</option>
                </select>
              </label>
            </div>

            <button
              type="button"
              className="primary-button"
              onClick={handleProfileSave}
              disabled={!profileDirty || profileSaving}
            >
              {profileSaving ? "Saving profile..." : "Save profile"}
            </button>
          </div>
        </GlassPanel>

        <GlassPanel>
          <div className="panel-header">
            <div>
              <span className="section-kicker">Preferences</span>
              <h2>Product settings</h2>
            </div>
          </div>

          <div className="preference-stack">
            <div className="config-section">
              <span className="field-label">Theme</span>
              <div className="inline-chip-row wrap">
                {[
                  { label: "Daylight", value: "daylight" },
                  { label: "Midnight", value: "midnight" },
                  { label: "Aurora", value: "aurora" },
                ].map((theme) => (
                  <button
                    key={theme.value}
                    type="button"
                    className={`pill-button ${preferenceForm.theme === theme.value ? "active" : ""}`.trim()}
                    onClick={() => updatePreferenceField("theme", theme.value)}
                  >
                    {theme.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="config-section">
              <span className="field-label">Default interview mode</span>
              <div className="inline-chip-row wrap">
                {[
                  { label: "Chat", value: "chat" },
                  { label: "Voice", value: "voice" },
                ].map((mode) => (
                  <button
                    key={mode.value}
                    type="button"
                    className={`pill-button ${preferenceForm.defaultInterviewMode === mode.value ? "active" : ""}`.trim()}
                    onClick={() => updatePreferenceField("defaultInterviewMode", mode.value)}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
            </div>

            <label htmlFor="profile-personal-api-key">
              Personal API key
              <input
                id="profile-personal-api-key"
                name="personalApiKey"
                type="password"
                placeholder="Optional per-user key"
                value={preferenceForm.personalApiKey}
                onChange={(event) => updatePreferenceField("personalApiKey", event.target.value)}
              />
            </label>

            <div className="detail-card">
              <span>Stored key</span>
              <p>{maskKey(preferenceForm.personalApiKey)}</p>
              <p className="muted-copy">This MVP stores the preference locally in the browser only.</p>
            </div>

            <button type="button" className="primary-button" onClick={handlePreferenceSave} disabled={!preferenceDirty}>
              Save preferences
            </button>
          </div>
        </GlassPanel>
      </section>

      <GlassPanel>
        <div className="panel-header">
          <div>
            <span className="section-kicker">Achievements</span>
            <h3>Badges and level</h3>
          </div>
        </div>
        <div className="detail-card">
          <span>Current level</span>
          <strong>
            Level {currentLevel.level} — {currentLevel.label}
          </strong>
          <p>
            {xp} XP | {progressToNext}% to next level
          </p>
          <div className="xp-track" style={{ marginTop: "8px" }}>
            <div className="xp-fill" style={{ width: `${progressToNext}%` }} />
          </div>
        </div>
        <p className="field-label" style={{ marginTop: "1rem" }}>
          Badges ({earnedBadges.length}/{allBadges.length} earned)
        </p>
        <BadgeGrid earnedBadges={earnedBadges} allBadges={allBadges} />
      </GlassPanel>

      <GlassPanel>
        <div className="panel-header">
          <div>
            <span className="section-kicker">Session</span>
            <h3>Account actions</h3>
          </div>
        </div>

        <div className="split-grid compact-grid">
          <article className="detail-card">
            <span>Current status</span>
            <p>Profile changes are stored locally for this MVP.</p>
          </article>
          <article className="detail-card">
            <span>Sign out</span>
            <p>End the current local session and return to the auth screen.</p>
            <button
              type="button"
              className="ghost-button"
              onClick={() => {
                logout();
                navigate("/auth");
              }}
            >
              Log out
            </button>
          </article>
        </div>
      </GlassPanel>
    </div>
  );
}
