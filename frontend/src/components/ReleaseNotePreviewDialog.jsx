import Dialog from "@mui/material/Dialog";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import Button from "@mui/material/Button";

import ReleaseNotePreview
from "./ReleaseNotePreview";
import ReleaseNoteDemoAction from "./ReleaseNoteDemoAction";
import { getPublishedDate } from "../utils/releaseNoteUtils";

function ReleaseNotePreviewDialog({
  open,
  releaseNote,
  onClose,
}) {

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="md"
      fullWidth
      className="release-note-view-dialog"
      aria-labelledby="release-note-preview-title"
    >

      <DialogContent className="release-note-view-content">

        <ReleaseNotePreview
          releaseNote={releaseNote}
          publishedDate={getPublishedDate(releaseNote)}
          onClose={onClose}
          titleId="release-note-preview-title"
        />

      </DialogContent>

      <DialogActions>

        <ReleaseNoteDemoAction releaseNote={releaseNote} />

        <Button
          onClick={onClose}
          className="release-note-close-action"
        >
          Close
        </Button>

      </DialogActions>

    </Dialog>
  );
}

export default ReleaseNotePreviewDialog;