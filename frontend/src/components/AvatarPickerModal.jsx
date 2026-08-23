import { useState, useRef } from "react";
import { BUILT_IN_AVATARS, getUserAvatar, setUserAvatar } from "../utils/avatars";
import "./AvatarPickerModal.css";

export default function AvatarPickerModal({ isOpen, onClose, onAvatarUpdated }) {
  const current = getUserAvatar();
  const [activeTab, setActiveTab] = useState(current?.type === "custom" ? "upload" : "presets");
  const [selectedPresetId, setSelectedPresetId] = useState(current?.type === "preset" ? current.id : BUILT_IN_AVATARS[0].id);
  const [categoryFilter, setCategoryFilter] = useState("All");

  // Custom Upload state
  const [customPreview, setCustomPreview] = useState(current?.type === "custom" ? current.dataUrl : null);
  const [customFileName, setCustomFileName] = useState("");
  const [uploadError, setUploadError] = useState("");
  const fileInputRef = useRef(null);

  if (!isOpen) return null;

  const categories = ["All", "Superhero", "Anime", "Sci-Fi", "Fantasy", "Action"];

  const filteredAvatars = categoryFilter === "All"
    ? BUILT_IN_AVATARS
    : BUILT_IN_AVATARS.filter((a) => a.category.toLowerCase().includes(categoryFilter.toLowerCase()));

  const handleFileSelect = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setUploadError("Please select a valid image file (PNG, JPG, WEBP, etc.)");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setUploadError("Image size must be less than 5MB.");
      return;
    }

    setUploadError("");
    setCustomFileName(file.name);

    const reader = new FileReader();
    reader.onload = (e) => {
      setCustomPreview(e.target.result);
    };
    reader.onerror = () => {
      setUploadError("Failed to read file.");
    };
    reader.readAsDataURL(file);
  };

  const handleSavePreset = () => {
    const chosen = BUILT_IN_AVATARS.find((a) => a.id === selectedPresetId) || BUILT_IN_AVATARS[0];
    const avatarData = {
      type: "preset",
      id: chosen.id,
      name: chosen.name,
      accentColor: chosen.accentColor,
      bgGradient: chosen.bgGradient,
      svg: chosen.svg,
    };
    setUserAvatar(avatarData);
    if (onAvatarUpdated) onAvatarUpdated(avatarData);
    onClose();
  };

  const handleSaveCustom = () => {
    if (!customPreview) {
      setUploadError("Please upload an image first.");
      return;
    }
    const avatarData = {
      type: "custom",
      dataUrl: customPreview,
      name: customFileName || "Custom Avatar",
    };
    setUserAvatar(avatarData);
    if (onAvatarUpdated) onAvatarUpdated(avatarData);
    onClose();
  };

  const selectedPresetObj = BUILT_IN_AVATARS.find((a) => a.id === selectedPresetId) || BUILT_IN_AVATARS[0];

  return (
    <div className="cm-modal-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="cm-avatar-modal" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="cm-modal-header">
          <div>
            <span className="cm-modal-kicker">PROFILE CUSTOMIZATION</span>
            <h2>Change Profile Picture</h2>
            <p>Select a cinematic avatar character or upload your own photo.</p>
          </div>
          <button type="button" className="cm-modal-close" onClick={onClose} aria-label="Close modal">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" width="20" height="20">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Tab switcher */}
        <div className="cm-tab-switcher">
          <button
            type="button"
            className={`cm-tab-btn ${activeTab === "presets" ? "active" : ""}`}
            onClick={() => setActiveTab("presets")}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18">
              <rect x="3" y="3" width="7" height="7" rx="1.5" />
              <rect x="14" y="3" width="7" height="7" rx="1.5" />
              <rect x="14" y="14" width="7" height="7" rx="1.5" />
              <rect x="3" y="14" width="7" height="7" rx="1.5" />
            </svg>
            Choose Avatar Preset
          </button>

          <button
            type="button"
            className={`cm-tab-btn ${activeTab === "upload" ? "active" : ""}`}
            onClick={() => setActiveTab("upload")}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="17 8 12 3 7 8" />
              <line x1="12" y1="3" x2="12" y2="15" />
            </svg>
            Upload Photo
          </button>
        </div>

        {/* Tab 1: Presets */}
        {activeTab === "presets" && (
          <div className="cm-presets-panel">
            {/* Category Filter Pills */}
            <div className="cm-category-pills">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={`cm-cat-pill ${categoryFilter === cat ? "active" : ""}`}
                  onClick={() => setCategoryFilter(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Avatar Grid */}
            <div className="cm-avatar-grid">
              {filteredAvatars.map((item) => {
                const isSelected = selectedPresetId === item.id;
                return (
                  <div
                    key={item.id}
                    className={`cm-avatar-card ${isSelected ? "selected" : ""}`}
                    onClick={() => setSelectedPresetId(item.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") setSelectedPresetId(item.id);
                    }}
                  >
                    <div
                      className="cm-avatar-art"
                      style={{ background: item.bgGradient }}
                      dangerouslySetInnerHTML={{ __html: item.svg }}
                    />
                    <div className="cm-avatar-info">
                      <span className="cm-avatar-name">{item.name}</span>
                      <span className="cm-avatar-tag">{item.badge}</span>
                    </div>
                    {isSelected && (
                      <div className="cm-selected-badge" aria-label="Selected">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" width="14" height="14">
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Footer */}
            <div className="cm-modal-footer">
              <div className="cm-preview-badge">
                <div
                  className="cm-mini-preview"
                  dangerouslySetInnerHTML={{ __html: selectedPresetObj?.svg }}
                />
                <div>
                  <strong>{selectedPresetObj?.name}</strong>
                  <span>Selected Avatar</span>
                </div>
              </div>

              <div className="cm-action-group">
                <button type="button" className="cm-btn-secondary" onClick={onClose}>
                  Cancel
                </button>
                <button type="button" className="cm-btn-primary" onClick={handleSavePreset}>
                  Use Avatar
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Upload Custom Photo */}
        {activeTab === "upload" && (
          <div className="cm-upload-panel">
            <input
              type="file"
              ref={fileInputRef}
              accept="image/png, image/jpeg, image/webp, image/gif"
              style={{ display: "none" }}
              onChange={handleFileSelect}
            />

            <div className="cm-upload-split">
              {/* Drop/Click Zone */}
              <div
                className="cm-drop-zone"
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  if (e.dataTransfer.files?.[0]) {
                    const fakeEvent = { target: { files: e.dataTransfer.files } };
                    handleFileSelect(fakeEvent);
                  }
                }}
              >
                <div className="cm-upload-icon-circle">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="32" height="32">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <polyline points="17 8 12 3 7 8" />
                    <line x1="12" y1="3" x2="12" y2="15" />
                  </svg>
                </div>
                <h3>Choose an Image from Computer</h3>
                <p>Click to open native file browser or drag and drop here</p>
                <span className="cm-upload-hint">Supported: PNG, JPG, WEBP • Max 5MB</span>

                <button
                  type="button"
                  className="cm-browse-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    fileInputRef.current?.click();
                  }}
                >
                  Browse Files
                </button>
              </div>

              {/* Live Preview Column */}
              <div className="cm-preview-column">
                <span className="cm-preview-title">AVATAR PREVIEW</span>
                <div className="cm-preview-circle">
                  {customPreview ? (
                    <img src={customPreview} alt="Selected Avatar Preview" />
                  ) : (
                    <div className="cm-empty-preview">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="48" height="48">
                        <circle cx="12" cy="12" r="10" />
                        <path d="M8 14s1.5 2 4 2 4-2 4-2" />
                        <line x1="9" y1="9" x2="9.01" y2="9" />
                        <line x1="15" y1="9" x2="15.01" y2="9" />
                      </svg>
                      <span>No image selected</span>
                    </div>
                  )}
                </div>

                {customFileName && (
                  <div className="cm-file-meta">
                    <span className="cm-file-name">{customFileName}</span>
                    <button
                      type="button"
                      className="cm-clear-file"
                      onClick={() => {
                        setCustomPreview(null);
                        setCustomFileName("");
                        if (fileInputRef.current) fileInputRef.current.value = "";
                      }}
                    >
                      Clear
                    </button>
                  </div>
                )}

                {uploadError && <div className="cm-upload-error">{uploadError}</div>}
              </div>
            </div>

            {/* Footer */}
            <div className="cm-modal-footer">
              <span className="cm-footer-note">Your profile photo will be saved locally on your device.</span>
              <div className="cm-action-group">
                <button type="button" className="cm-btn-secondary" onClick={onClose}>
                  Cancel
                </button>
                <button
                  type="button"
                  className="cm-btn-primary"
                  disabled={!customPreview}
                  onClick={handleSaveCustom}
                >
                  Save Photo
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
