import "../styles/ReleaseNotesAdmin.css";

import { useEffect, useState } from "react";

import Tabs from "@mui/material/Tabs";
import Tab from "@mui/material/Tab";

import ReleaseNotesGrid from "../components/grids/ReleaseNotesGrid";
import {
  getReleaseNotes,
  addReleaseNote,
  updateReleaseNote,
  deleteReleaseNote,
  togglePublish,
} from "../services/api";

import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import TextField from "@mui/material/TextField";
import Button from "@mui/material/Button";
import MenuItem from "@mui/material/MenuItem";
import ReleaseNotePreview
from "../components/ReleaseNotePreview";
import ReleaseNoteDemoAction
from "../components/ReleaseNoteDemoAction";

import Autocomplete from "@mui/material/Autocomplete";
import Chip from "@mui/material/Chip";
import {
  getPublishedDate,
  getReleaseNoteContent,
} from "../utils/releaseNoteUtils";
import {
  showErrorToast,
  showSuccessToast,
} from "../utils/toastUtils";

function ReleaseNotesAdmin() {
  const [releaseNotes, setReleaseNotes] =
    useState([]);
  const [isLoading, setIsLoading] =
    useState(true);
  const [loadError, setLoadError] =
    useState("");
  const [isSaving, setIsSaving] =
    useState(false);
  const [isDeleting, setIsDeleting] =
    useState(false);
  const [publishingNoteId, setPublishingNoteId] =
    useState(null);

  const [activeTab, setActiveTab] =
    useState(0);

  const [searchTerm, setSearchTerm] =
  useState("");

  const [addDialogOpen, setAddDialogOpen] =
  useState(false);

  const [title, setTitle] =
  useState("");

  const [version, setVersion] =
  useState("");

  const [releaseType, setReleaseType] =
  useState("Major Release");

  const [audiences, setAudiences] =
  useState(["All Employees"]);

  const [summary, setSummary] =
  useState("");

  const [features, setFeatures] =
  useState("");

  const [benefits, setBenefits] =
  useState("");

  const [improvements, setImprovements] =
  useState("");

  const [knownIssues, setKnownIssues] =
  useState("");

  const [actionRequired, setActionRequired] =
  useState("");

const [visibleSections, setVisibleSections] =
  useState([
    "summary",
    "features",
    "benefits",
    "improvements",
    "knownIssues",
    "actionRequired",
  ]);

  const [editingNote, setEditingNote] =
  useState(null);

  const [dialogMode, setDialogMode] =
  useState("add");

  const [deleteDialogOpen, setDeleteDialogOpen] =
  useState(false);

  const [noteToDelete, setNoteToDelete] =
  useState(null);

  const [viewDialogOpen, setViewDialogOpen] =
  useState(false);

  const [selectedNote, setSelectedNote] =
  useState(null);

  const [previewOpen, setPreviewOpen] =
  useState(false);


function handleEdit(note) {

  setDialogMode("edit");
  setEditingNote(note);

  setTitle(note.Title || "");
  setVersion(note.Version || "");
  setSummary(note.Summary || "");


  const parsedContent = getReleaseNoteContent(note);

   const visibilityBlock =
    parsedContent.find(
      block =>
        block.type === "visibility"
    );

   setVisibleSections(
     Array.isArray(visibilityBlock?.sections)
       ? visibilityBlock.sections
       : [
       "summary",
       "features",
       "benefits",
       "improvements",
       "knownIssues",
       "actionRequired",
     ]
  );

  const featuresBlock =
    parsedContent.find(
      block =>
        block.type === "features"
    );

  const benefitsBlock =
    parsedContent.find(
      block =>
        block.type === "benefits"
    );

  const improvementsBlock =
    parsedContent.find(
      block =>
        block.type ===
        "improvements"
    );

  const knownIssuesBlock =
    parsedContent.find(
      block =>
        block.type ===
        "knownIssues"
    );

  const actionRequiredBlock =
    parsedContent.find(
      block =>
        block.type ===
        "actionRequired"
    );

  const releaseTypeBlock =
  parsedContent.find(
    block =>
      block.type === "releaseType"
  );

const audienceBlock =
  parsedContent.find(
    block =>
      block.type === "audience"
  );

  setFeatures(
    Array.isArray(featuresBlock?.items)
      ? featuresBlock.items.join("\n")
      : ""
  );

  setBenefits(
    Array.isArray(benefitsBlock?.items)
      ? benefitsBlock.items.join("\n")
      : ""
  );

  setImprovements(
    Array.isArray(improvementsBlock?.items)
      ? improvementsBlock.items.join("\n")
      : ""
  );

  setKnownIssues(
    Array.isArray(knownIssuesBlock?.items)
      ? knownIssuesBlock.items.join("\n")
      : ""
  );

  setActionRequired(
    actionRequiredBlock?.content
      || ""
  );

  setReleaseType(
  releaseTypeBlock?.value ||
  "Major Release"
);

setAudiences(
  Array.isArray(audienceBlock?.value)
    ? audienceBlock.value
    : audienceBlock?.value
      ? [audienceBlock.value]
      : ["All Employees"]
);

  setAddDialogOpen(true);
}

 function handleDelete(note) {
  setNoteToDelete(note);
  setDeleteDialogOpen(true);
}

 async function handleTogglePublish(
  note
) {
  if (publishingNoteId !== null) {
    return;
  }

  setPublishingNoteId(note.ReleaseNoteId);
  try {
    await togglePublish(
      note.ReleaseNoteId
    );

    await loadReleaseNotes();
    showSuccessToast(
      Number(note.IsPublished) === 1 || note.IsPublished === true
        ? "Release note unpublished."
        : "Release note published."
    );
  } catch (error) {
    console.error("Unable to update release note publication:", error);
    showErrorToast(
      error.response?.data?.message ||
        "Unable to update the release note publication status."
    );
  } finally {
    setPublishingNoteId(null);
  }
}

function closeDeleteDialog() {
  setDeleteDialogOpen(false);
  setNoteToDelete(null);
}

function openAddDialog() {
  setDialogMode("add");
  setEditingNote(null);
  setTitle("");
  setVersion("");
  setSummary("");
  setFeatures("");
  setBenefits("");
  setImprovements("");
  setKnownIssues("");
  setActionRequired("");
  setReleaseType(
  "Major Release"
);
setVisibleSections([
  "summary",
  "features",
  "benefits",
  "improvements",
  "knownIssues",
  "actionRequired",
]);

setAudiences(
  ["All Employees"]
);
  setAddDialogOpen(true);
}


  function closeAddDialog() {
  setAddDialogOpen(false);
 }

 function handleView(note) {
  setSelectedNote(note);
  setPreviewOpen(true);
}

function closePreviewDialog() {
  setPreviewOpen(false);
  setSelectedNote(null);
}

  function closeViewDialog() {
  setViewDialogOpen(false);
  setSelectedNote(null);
}

async function saveReleaseNote() {
  if (isSaving) {
    return;
  }

  setIsSaving(true);
  try {
    const isEditingPublishedNote =
      editingNote?.IsPublished === true ||
      Number(editingNote?.IsPublished) === 1;
    const publishedDate = getPublishedDate(editingNote);

    const contentJson =
    JSON.stringify([
      ...(isEditingPublishedNote && publishedDate !== "-"
        ? [{
            type: "publishedInfo",
            value: publishedDate,
          }]
        : []),
  
      {
        type: "visibility",
        sections: visibleSections,
      },

      {
        type: "releaseType",
        value: releaseType,
      },

      {
        type: "audience",
        value: audiences,
      },
      {
        type: "summary",
        content: summary,
      },

      {
        type: "features",
        items: features
          .split("\n")
          .filter(Boolean),
      },

      {
        type: "benefits",
        items: benefits
          .split("\n")
          .filter(Boolean),
      },

      {
        type: "improvements",
        items: improvements
          .split("\n")
          .filter(Boolean),
      },

      {
        type: "knownIssues",
        items: knownIssues
          .split("\n")
          .filter(Boolean),
      },

      {
        type: "actionRequired",
        content: actionRequired,
      },
    ]);

    if (dialogMode === "add") {

      await addReleaseNote({
        title,
        version,
        summary,
        contentJson,
      });

    } else {

      await updateReleaseNote(
        editingNote.ReleaseNoteId,
        {
          title,
          version,
          summary,
          contentJson,
        }
      );

    }
    
    await loadReleaseNotes();

    closeAddDialog();
    showSuccessToast(
      dialogMode === "add"
        ? "Release note created."
        : "Release note updated."
    );

  } catch (error) {
    console.error("Unable to save release note:", error);
    showErrorToast(
      error.response?.data?.message ||
        "Unable to save the release note."
    );
  } finally {
    setIsSaving(false);
  }
}

async function confirmDeleteReleaseNote() {
  if (!noteToDelete || isDeleting) {
    return;
  }

  setIsDeleting(true);
  try {
    await deleteReleaseNote(
      noteToDelete.ReleaseNoteId
    );

    await loadReleaseNotes();

    closeDeleteDialog();
    showSuccessToast("Release note deleted.");
  } catch (error) {
    console.error("Unable to delete release note:", error);
    showErrorToast(
      error.response?.data?.message ||
        "Unable to delete the release note."
    );
  } finally {
    setIsDeleting(false);
  }
}
 

  async function loadReleaseNotes() {
    setIsLoading(true);
    setLoadError("");

    try {
      const data =
        await getReleaseNotes();

      if (!Array.isArray(data)) {
        throw new Error("The server returned an invalid release notes response.");
      }

      setReleaseNotes(data);
      return true;
    } catch (error) {
      console.error("Unable to load release notes:", error);
      setLoadError(
        error.response?.data?.message ||
          error.message ||
          "Unable to load release notes."
      );
      return false;
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadReleaseNotes();
  }, []);




  return (
    <div className="release-notes-page">

      <h1 className="release-notes-title">
        Admin Panel
      </h1>

      <div className="admin-panel-card">

        <Tabs
          value={activeTab}
          onChange={(_, value) =>
            setActiveTab(value)
          }
        >
          <Tab
            label="Release Notes"
          />

          <Tab
            label="Announcements"
            disabled
          />
        </Tabs>

        {activeTab === 0 && (
          <>
            

            <div className="release-notes-toolbar">

 <input
  type="text"
  placeholder="Search Release Notes"
  className="release-notes-search"
  value={searchTerm}
  onChange={(event) =>
    setSearchTerm(
      event.target.value
    )
  }
/>

  <button
  className="add-release-note-btn"
  onClick={openAddDialog}
>
  + Add Release Note
</button>

</div>
{isLoading ? (
  <p className="release-notes-load-status" role="status">
    Loading release notes...
  </p>
) : loadError ? (
  <div className="release-notes-load-error" role="alert">
    <p>{loadError}</p>
    <Button
      variant="outlined"
      onClick={loadReleaseNotes}
    >
      Retry
    </Button>
  </div>
) : (
  <ReleaseNotesGrid
    releaseNotes={releaseNotes}
    searchTerm={searchTerm}
    publishingNoteId={publishingNoteId}
    onView={handleView}
    onEdit={handleEdit}
    onDelete={handleDelete}
    onTogglePublish={handleTogglePublish}
  />
)}
          </>
        )}

      </div>
<Dialog
  open={addDialogOpen}
onClose={() => {
  if (!isSaving) closeAddDialog();
}}
  className="release-note-editor-dialog"
  maxWidth="lg"
  fullWidth
  PaperProps={{
    className: "release-note-editor-paper",
    sx: {
      height: "min(88vh, 920px)",
      maxHeight: "calc(100% - 32px)",
    },
  }}
>
  <>

  <DialogTitle className="release-note-editor-title">
    <span className="release-note-editor-kicker">
      Release notes / {dialogMode === "add" ? "New draft" : "Edit"}
    </span>
    <span className="release-note-editor-heading">
      {dialogMode === "add" ? "Create release note" : "Edit release note"}
    </span>
    <span className="release-note-editor-subtitle">
      Build the update and review how it will appear to employees.
    </span>
  </DialogTitle>

  
</>

  <DialogContent
    className="skill-dialog-content release-note-editor-content"
  >
  <div className="builder-layout">

  <div className="builder-form">

    <div className="builder-section-header">
  Visible Sections
</div>

<div className="content-builder-card">

  <Autocomplete
    multiple
    options={[
      "summary",
      "features",
      "benefits",
      "improvements",
      "knownIssues",
      "actionRequired",
    ]}
    value={visibleSections}
    onChange={(_, value) =>
      setVisibleSections(value)
    }
    renderTags={(value, getTagProps) =>
      value.map((option, index) => (

        <Chip
          label={
            option === "knownIssues"
              ? "Known Issues"
              : option === "actionRequired"
              ? "Action Required"
              : option.charAt(0).toUpperCase() +
                option.slice(1)
          }
          {...getTagProps({ index })}
          key={option}
        />

      ))
    }
    renderInput={(params) => (
      <TextField
        {...params}
        label="Visible Sections"
        placeholder="Select sections"
      />
    )}
  />

</div>

    <div className="builder-identity-grid">

    <div className="content-builder-card">

      <TextField
        label="Title"
        value={title}
        onChange={(event) =>
          setTitle(event.target.value)
        }
        fullWidth
        size="small"
      />

    </div>

    <div className="content-builder-card">

      <TextField
        label="Version"
        value={version}
        onChange={(event) =>
          setVersion(event.target.value)
        }
        fullWidth
        size="small"
      />

    </div>

    </div>

    <div className="content-builder-card">

      <TextField
        select
        label="Release Type"
        value={releaseType}
        onChange={(event) =>
          setReleaseType(
            event.target.value
          )
        }
        fullWidth
        size="small"
      >
        <MenuItem value="Major Release">
          Major Release
        </MenuItem>

        <MenuItem value="Minor Release">
          Minor Release
        </MenuItem>

        <MenuItem value="Hotfix">
          Hotfix
        </MenuItem>

        <MenuItem value="Announcement">
          Announcement
        </MenuItem>

      </TextField>

    </div>

    <div className="content-builder-card">

  <Autocomplete
    multiple
    options={[
      "All Employees",
      "HR",
      "Managers",
      "Engineering",
    ]}
    value={audiences}
    onChange={(_, value) =>
      setAudiences(value)
    }
    renderTags={(value, getTagProps) =>
      value.map((option, index) => (

        <Chip
          label={option}
          {...getTagProps({ index })}
          key={option}
        />

      ))
    }
    renderInput={(params) => (
      <TextField
        {...params}
        label="Target Audience"
        placeholder="Select audience"
      />
    )}
  />

</div>

    <div className="builder-section-header">
      Content Builder
    </div>

    <div className="content-builder-card">

      <TextField
        label="Summary"
        value={summary}
        onChange={(event) =>
          setSummary(
            event.target.value
          )
        }
        multiline
        rows={4}
        fullWidth
      />

    </div>

    <div className="content-builder-card">

      <TextField
        label="Features"
        value={features}
        onChange={(event) =>
          setFeatures(
            event.target.value
          )
        }
        multiline
        rows={4}
        fullWidth
        helperText="One feature per line"
      />

    </div>

    <div className="content-builder-card">

      <TextField
        label="Benefits"
        value={benefits}
        onChange={(event) =>
          setBenefits(
            event.target.value
          )
        }
        multiline
        rows={4}
        fullWidth
        helperText="One benefit per line"
      />

    </div>

    <div className="content-builder-card">

      <TextField
        label="Improvements"
        value={improvements}
        onChange={(event) =>
          setImprovements(
            event.target.value
          )
        }
        multiline
        rows={4}
        fullWidth
      />

    </div>

    <div className="content-builder-card">

      <TextField
        label="Known Issues"
        value={knownIssues}
        onChange={(event) =>
          setKnownIssues(
            event.target.value
          )
        }
        multiline
        rows={4}
        fullWidth
      />

    </div>

    <div className="content-builder-card">

      <TextField
        label="Action Required"
        value={actionRequired}
        onChange={(event) =>
          setActionRequired(
            event.target.value
          )
        }
        multiline
        rows={4}
        fullWidth
      />

    </div>

  </div>

  <div className="builder-preview">

  <div className="builder-preview-heading">
    <div>
      <span className="builder-preview-kicker">Live preview</span>
      <span className="builder-preview-audience">Employee view</span>
    </div>
    <span className="builder-preview-hint">Updates as you edit</span>
  </div>

  <div className="builder-preview-canvas">
  <ReleaseNotePreview
    releaseNote={{
      Title: title,
      Version: version,
      Summary: summary,
      IsPublished:
        editingNote?.IsPublished ?? false,
      ContentJson: JSON.stringify([
        {
          type: "visibility",
          sections: visibleSections,
        },
        ...(editingNote?.IsPublished === true ||
        Number(editingNote?.IsPublished) === 1
          ? [{
              type: "publishedInfo",
              value: getPublishedDate(editingNote),
            }]
          : []),
        {
          type: "releaseType",
          value: releaseType,
        },
        {
          type: "audience",
          value: audiences,
        },
        {
          type: "features",
          items: features
            .split("\n")
            .filter(Boolean),
        },
        {
          type: "benefits",
          items: benefits
            .split("\n")
            .filter(Boolean),
        },
        {
          type: "improvements",
          items: improvements
            .split("\n")
            .filter(Boolean),
        },
        {
          type: "knownIssues",
          items: knownIssues
            .split("\n")
            .filter(Boolean),
        },
        {
          type: "actionRequired",
          content: actionRequired,
        },
      ]),
    }}
  />
  <div className="release-note-demo-action-container">
    <ReleaseNoteDemoAction releaseNote={{ Title: title }} />
  </div>
  </div>

</div>

</div>
</DialogContent>
  <DialogActions>
    <Button
      onClick={closeAddDialog}
      disabled={isSaving}
    >
      Cancel
    </Button>

    <Button
      variant="contained"
      onClick={saveReleaseNote}
      disabled={isSaving}
      className="release-note-primary-action"
    >
      {isSaving
        ? "Saving..."
        : dialogMode === "add"
          ? "Create"
          : "Update"}
    </Button>
  </DialogActions>
  </Dialog>


<Dialog
  open={deleteDialogOpen}
  onClose={() => {
    if (!isDeleting) closeDeleteDialog();
  }}
  maxWidth="xs"
  fullWidth
>

  <DialogTitle>
    Delete Release Note
  </DialogTitle>

  <DialogContent>

    Are you sure you want to delete

    <strong>
      {" "}
      {noteToDelete?.Title}
    </strong>

    ?

    <br />
    <br />

    This action cannot be undone.

  </DialogContent>

  <DialogActions>

    <Button
      onClick={closeDeleteDialog}
      disabled={isDeleting}
    >
      Cancel
    </Button>

    <Button
      variant="contained"
      onClick={
        confirmDeleteReleaseNote
      }
      disabled={isDeleting}
    >
      {isDeleting ? "Deleting..." : "Delete"}
    </Button>

  </DialogActions>

</Dialog>

<Dialog
  open={viewDialogOpen}
  onClose={closeViewDialog}
  maxWidth="md"
  fullWidth
>

  <DialogTitle>
    Release Note Details
  </DialogTitle>

  <DialogContent
    className="skill-dialog-content"
  >

    <TextField
      label="Title"
      value={
        selectedNote?.Title || ""
      }
      fullWidth
      size="small"
      InputProps={{
        readOnly: true,
      }}
    />

    <TextField
      label="Version"
      value={
        selectedNote?.Version || ""
      }
      fullWidth
      size="small"
      InputProps={{
        readOnly: true,
      }}
    />

    <TextField
      label="Summary"
      value={
        selectedNote?.Summary || ""
      }
      fullWidth
      multiline
      rows={6}
      InputProps={{
        readOnly: true,
      }}
    />

    <TextField
      label="Status"
      value={
        selectedNote?.IsPublished
          ? "Published"
          : "Draft"
      }
      fullWidth
      size="small"
      InputProps={{
        readOnly: true,
      }}
    />

  </DialogContent>

  <DialogActions>

    <Button
      onClick={closeViewDialog}
    >
      Close
    </Button>

  </DialogActions>

</Dialog>

<Dialog
  open={previewOpen}
  onClose={closePreviewDialog}
  maxWidth="md"
  fullWidth
  className="release-note-view-dialog"
>
  <DialogContent className="release-note-view-content">

  <ReleaseNotePreview
    releaseNote={selectedNote}
    onClose={closePreviewDialog}
  />

</DialogContent>

  <DialogActions>

    <Button
      onClick={closePreviewDialog}
    >
      Close
    </Button>

  </DialogActions>

</Dialog>
    </div>
  );
}

export default ReleaseNotesAdmin;