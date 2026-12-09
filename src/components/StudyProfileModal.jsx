import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';

/**
 * Accessible dialog allowing students to personalize major, academic level, and study goal.
 */
export function StudyProfileModal({ isOpen, profile, onSave, onClose }) {
  const [major, setMajor] = useState(profile.major);
  const [year, setYear] = useState(profile.year);
  const [goal, setGoal] = useState(profile.goal);
  const majorInputRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setMajor(profile.major);
      setYear(profile.year);
      setGoal(profile.goal);
      majorInputRef.current?.focus();
    }
  }, [isOpen, profile]);

  if (!isOpen) return null;

  const handleSubmit = (event) => {
    event.preventDefault();
    onSave({
      major: major.trim() || 'Computer Science',
      year,
      goal,
    });
    onClose();
  };

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="modal-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="profile-modal-title"
      >
        <div className="modal-header">
          <h2 id="profile-modal-title" className="modal-title">
            Personalize Study Profile
          </h2>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close study profile dialog"
          >
            <X size={17} aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="field-group">
            <label htmlFor="profile-major" className="field-label">
              Major / Stream
            </label>
            <input
              ref={majorInputRef}
              id="profile-major"
              type="text"
              className="text-input"
              maxLength={80}
              value={major}
              onChange={(e) => setMajor(e.target.value)}
              placeholder="e.g., B.Tech CSE, B.Com, Physics, Law"
            />
          </div>

          <div className="field-group">
            <label htmlFor="profile-year" className="field-label">
              Academic Level
            </label>
            <select
              id="profile-year"
              className="select-input"
              value={year}
              onChange={(e) => setYear(e.target.value)}
            >
              <option value="1st Year">1st Year Undergraduate</option>
              <option value="2nd Year">2nd Year Undergraduate</option>
              <option value="3rd Year">3rd Year Undergraduate</option>
              <option value="Final Year">Final Year / Capstone</option>
              <option value="Postgraduate / GATE">Postgraduate / Competitive Prep</option>
            </select>
          </div>

          <div className="field-group">
            <label htmlFor="profile-goal" className="field-label">
              Primary Study Goal
            </label>
            <select
              id="profile-goal"
              className="select-input"
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
            >
              <option value="Understand Concepts">Understand Concepts Deeply</option>
              <option value="Semester Exam Prep">Semester Exam Prep (High Scoring)</option>
              <option value="Quick Revision">Last-Minute Revision</option>
              <option value="Interview & Viva Prep">Interview & Viva Prep</option>
            </select>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 6 }}>
            <button type="button" className="secondary-btn" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="primary-btn">
              Save Profile
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
