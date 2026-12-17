import { useState, useEffect } from "react";
import Dialog from "@mui/material/Dialog";
import "../styles/RequestModal.css";
import {
  createRequest,
  updateRequest,
} from "../services/api";
import { showSuccessToast } from "../utils/toastUtils";
import {
  BUDGET_MAX,
  DESCRIPTION_MAX_LENGTH,
  getTodayISO,
  validateRequestForm,
} from "../utils/validation";

function RequestModal({
  isOpen,
  onClose,
  refreshRequests,
  editingRequest,
  viewMode,
}) {
  const [formData, setFormData] = useState({
    employee: "",
    department: "",
    category: "",
    event: "",
    eventDate: "",
    venue: "",
    headcount: "",
    budget: "",
    description: "",
    quarter: [],
  });
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [focusField, setFocusField] = useState("");

  const getFieldId = (fieldName) =>
    fieldName === "quarter"
      ? "request-quarter-q1"
      : `request-${fieldName}`;

  const hasFieldError = (fieldName) =>
    Boolean(errors[fieldName] && touched[fieldName]);

  useEffect(() => {
    if (editingRequest) {
      setFormData({
        employee: editingRequest.employee || "",
        department: editingRequest.department || "",
        category: editingRequest.category || "",
        event: editingRequest.event || "",
        eventDate: editingRequest.eventDate || "",
        venue: editingRequest.venue || "",
        headcount: editingRequest.headcount || "",
        budget: editingRequest.budget || "",
        description: editingRequest.description || "",
        quarter: Array.isArray(editingRequest.quarter)
          ? editingRequest.quarter
          : editingRequest.quarter
          ? [editingRequest.quarter]
          : [],
      });
    } else {
      setFormData({
        employee: "",
        department: "",
        category: "",
        event: "",
        eventDate: "",
        venue: "",
        headcount: "",
        budget: "",
        description: "",
        quarter: [],
      });
    }
  }, [editingRequest, isOpen]);

  useEffect(() => {
    if (isOpen) {
      setErrors({});
      setTouched({});
      setFormError("");
    }
  }, [isOpen, editingRequest]);

  useEffect(() => {
    if (!focusField) return;

    const inputId =
      focusField === "quarter"
        ? "request-quarter-q1"
        : `request-${focusField}`;
    document.getElementById(inputId)?.focus();
    setFocusField("");
  }, [focusField]);

  if (!isOpen) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value,
    });

    if (touched[name]) {
      setErrors((current) => ({
        ...current,
        [name]: validateRequestForm({ ...formData, [name]: value })[name],
      }));
    }
  };

  const handleBlur = (e) => {
    const { name } = e.target;
    const nextTouched = { ...touched, [name]: true };
    setTouched(nextTouched);
    setErrors(validateRequestForm(formData));
  };

  const handleQuarterChange = (quarter) => {
    const nextQuarters = formData.quarter.includes(quarter)
      ? formData.quarter.filter((selectedQuarter) => selectedQuarter !== quarter)
      : [...formData.quarter, quarter];
    const nextFormData = { ...formData, quarter: nextQuarters };

    setFormData(nextFormData);
    if (touched.quarter) {
      setErrors((current) => ({
        ...current,
        quarter: validateRequestForm(nextFormData).quarter,
      }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const validationErrors = validateRequestForm(formData);
    setErrors(validationErrors);
    setTouched(Object.keys(formData).reduce((fields, field) => ({
      ...fields,
      [field]: true,
    }), {}));
    setFormError("");

    if (Object.values(validationErrors).some(Boolean)) {
      setFocusField(
        Object.keys(validationErrors).find(
          (fieldName) => validationErrors[fieldName]
        )
      );
      return;
    }

    setIsSubmitting(true);

    try {
      if (editingRequest) {
        await updateRequest(
          editingRequest.id,
          formData
        );

      } else {
        await createRequest(formData);
      }

      await refreshRequests();

      showSuccessToast(
        editingRequest
          ? "Engagement request updated."
          : "Engagement request submitted."
      );
      onClose();
    } catch (error) {
      console.error(error);
      setFormError(
        editingRequest
          ? "Couldn't update the request. Check your connection and try again."
          : "Couldn't submit the request. Check your connection and try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const getFieldClassName = (fieldName) =>
    hasFieldError(fieldName) ? "field-invalid" : "";

  const renderError = (fieldName) => (
    hasFieldError(fieldName) ? (
      <span
        id={`${getFieldId(fieldName)}-error`}
        className="field-error"
      >
        {errors[fieldName]}
      </span>
    ) : null
  );

  return (
    <Dialog
      open={isOpen}
      onClose={() => {
        if (!isSubmitting) onClose();
      }}
      aria-labelledby="request-dialog-title"
      fullWidth
      maxWidth="md"
      slotProps={{
        paper: { className: "modal-content" },
      }}
    >
        <div className="modal-header">
          <h2 id="request-dialog-title">
            {viewMode
              ? "View Engagement Request"
              : editingRequest
              ? "Edit Engagement Request"
              : "New Engagement Request"}
          </h2>

          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close dialog"
          >
            ✕
          </button>
        </div>

        <form
          className="request-form"
          onSubmit={handleSubmit}
          aria-busy={isSubmitting}
          aria-label="Engagement request"
        >
          <div className="form-group">
            <label htmlFor="request-employee">
              Employee Name
              <span className="required" aria-hidden="true">*</span>
            </label>

            <input
              id="request-employee"
              type="text"
              name="employee"
              value={formData.employee}
              onChange={handleChange}
              onBlur={handleBlur}
              className={getFieldClassName("employee")}
              aria-required="true"
              aria-invalid={hasFieldError("employee")}
              aria-describedby={
                hasFieldError("employee")
                  ? "request-employee-error"
                  : undefined
              }
              disabled={viewMode}
            />
            {renderError("employee")}
          </div>
          <div className="form-group">
            <label htmlFor="request-department">
              Department
              <span className="required" aria-hidden="true">*</span>
            </label>

            <select
              id="request-department"
              name="department"
              value={formData.department}
              onChange={handleChange}
              onBlur={handleBlur}
              className={getFieldClassName("department")}
              aria-required="true"
              aria-invalid={hasFieldError("department")}
              aria-describedby={
                hasFieldError("department")
                  ? "request-department-error"
                  : undefined
              }
              disabled={viewMode}
            >
              <option value="">Select Department</option>
              <option value="Engineering">Engineering</option>
              <option value="Operations">Operations</option>
              <option value="Finance">Finance</option>
              <option value="HR">HR</option>
              <option value="Marketing">Marketing</option>
            </select>

            {renderError("department")}
          </div>

          <div className="form-group">
            <label htmlFor="request-category">
              Engagement Category
              <span className="required" aria-hidden="true">*</span>
            </label>

            <select
              id="request-category"
              name="category"
              value={formData.category}
              onChange={handleChange}
              onBlur={handleBlur}
              className={getFieldClassName("category")}
              aria-required="true"
              aria-invalid={hasFieldError("category")}
              aria-describedby={
                hasFieldError("category")
                  ? "request-category-error"
                  : undefined
              }
              disabled={viewMode}
            >
              <option value="">Select Category</option>
              <option value="Team Outing">
                Team Outing
              </option>
              <option value="Workshop">
                Workshop
              </option>
              <option value="Celebration">
                Celebration
              </option>
            </select>
            {renderError("category")}
          </div>

          <div className="form-group">
            <label htmlFor="request-eventDate">
              Event Date
              <span className="required" aria-hidden="true">*</span>
            </label>

            <input
              id="request-eventDate"
              type="date"
              name="eventDate"
              value={formData.eventDate}
              min={getTodayISO()}
              onChange={handleChange}
              onBlur={handleBlur}
              className={getFieldClassName("eventDate")}
              aria-required="true"
              aria-invalid={hasFieldError("eventDate")}
              aria-describedby={
                hasFieldError("eventDate")
                  ? "request-eventDate-error"
                  : undefined
              }
              disabled={viewMode}
            />
            {renderError("eventDate")}
          </div>

          <div className="form-group">
            <label htmlFor="request-event">
              Event Title
              <span className="required" aria-hidden="true">*</span>
            </label>

            <input
              id="request-event"
              type="text"
              name="event"
              value={formData.event}
              onChange={handleChange}
              onBlur={handleBlur}
              className={getFieldClassName("event")}
              aria-required="true"
              aria-invalid={hasFieldError("event")}
              aria-describedby={
                hasFieldError("event") ? "request-event-error" : undefined
              }
              disabled={viewMode}
            />
            {renderError("event")}
          </div>

          <div className="form-group">
            <label htmlFor="request-venue">
              Venue
              <span className="required" aria-hidden="true">*</span>
            </label>

            <input
              id="request-venue"
              type="text"
              name="venue"
              value={formData.venue}
              onChange={handleChange}
              onBlur={handleBlur}
              className={getFieldClassName("venue")}
              aria-required="true"
              aria-invalid={hasFieldError("venue")}
              aria-describedby={
                hasFieldError("venue") ? "request-venue-error" : undefined
              }
              disabled={viewMode}
            />
            {renderError("venue")}
          </div>

          <div className="form-group">
            <label htmlFor="request-headcount">
              Headcount
              <span className="required" aria-hidden="true">*</span>
            </label>

            <input
              id="request-headcount"
              type="text"
              inputMode="numeric"
              name="headcount"
              value={formData.headcount}
              onChange={handleChange}
              onBlur={handleBlur}
              className={getFieldClassName("headcount")}
              aria-required="true"
              aria-invalid={hasFieldError("headcount")}
              aria-describedby={
                hasFieldError("headcount")
                  ? "request-headcount-error"
                  : undefined
              }
              disabled={viewMode}
            />
            {renderError("headcount")}
          </div>

          <div className="form-group">
            <label htmlFor="request-budget">
              Budget
              <span className="required" aria-hidden="true">*</span>
            </label>

            <input
              id="request-budget"
              type="text"
              inputMode="decimal"
              name="budget"
              value={formData.budget}
              onChange={handleChange}
              onBlur={handleBlur}
              className={getFieldClassName("budget")}
              max={BUDGET_MAX}
              aria-required="true"
              aria-invalid={hasFieldError("budget")}
              aria-describedby={
                hasFieldError("budget") ? "request-budget-error" : undefined
              }
              disabled={viewMode}
            />
            {renderError("budget")}
          </div>

          <div className="form-group full-width">
            <label htmlFor="request-description">Description</label>

            <textarea
              id="request-description"
              rows="4"
              name="description"
              value={formData.description}
              onChange={handleChange}
              onBlur={handleBlur}
              className={getFieldClassName("description")}
              maxLength={DESCRIPTION_MAX_LENGTH}
              aria-invalid={hasFieldError("description")}
              aria-describedby={[
                "request-description-count",
                hasFieldError("description")
                  ? "request-description-error"
                  : "",
              ].filter(Boolean).join(" ")}
              disabled={viewMode}
            />
            <div className="description-meta">
              <span id="request-description-count">
                {formData.description.length} / {DESCRIPTION_MAX_LENGTH} characters
              </span>
              {renderError("description")}
            </div>
          </div>

          <fieldset
            className="form-group full-width quarter-fieldset"
            aria-invalid={hasFieldError("quarter")}
            aria-describedby={
              hasFieldError("quarter")
                ? "request-quarter-error"
                : undefined
            }
          >
            <legend>
              Quarter (select at least one)
              <span className="required" aria-hidden="true">*</span>
            </legend>

            <div
              className={`quarter-options ${getFieldClassName("quarter")}`}
              onBlur={() => {
                setTouched((current) => ({ ...current, quarter: true }));
                setErrors(validateRequestForm(formData));
              }}
            >
              {[
                "Q1",
                "Q2",
                "Q3",
                "Q4",
              ].map((quarter) => (
                <label className="quarter-option" key={quarter}>
                  <input
                    id={`request-quarter-${quarter.toLowerCase()}`}
                    type="checkbox"
                    name="quarter"
                    value={quarter}
                    checked={formData.quarter.includes(quarter)}
                    onChange={() => handleQuarterChange(quarter)}
                    aria-invalid={hasFieldError("quarter")}
                    disabled={viewMode}
                  />
                  <span>{quarter}</span>
                </label>
              ))}
            </div>
            {renderError("quarter")}
          </fieldset>

          <div className="button-group">
            {formError && (
              <p className="form-error" role="alert">
                {formError}
              </p>
            )}
            <button
              type="button"
              className="cancel-btn"
              onClick={onClose}
              disabled={isSubmitting}
            >
              {viewMode ? "Close" : "Cancel"}
            </button>

            {!viewMode && (
              <button
                type="submit"
                className="submit-btn"
                disabled={isSubmitting}
              >
                {isSubmitting
                  ? editingRequest
                    ? "Updating..."
                    : "Submitting..."
                  : editingRequest
                  ? "Update"
                  : "Submit"}
              </button>
            )}
          </div>
        </form>
    </Dialog>
  );
}

export default RequestModal;