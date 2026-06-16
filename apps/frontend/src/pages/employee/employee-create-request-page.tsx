import { type FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { useCategories } from '@/features/master-data/hooks/use-categories';
import { useCreateRequest } from '@/features/requests/hooks/use-create-request';
import { useLocations } from '@/features/master-data/hooks/use-locations';
import { usePriorities } from '@/features/master-data/hooks/use-priorities';
import {
  type CreateRequestFormValues,
  type CreateRequestValidationErrors,
  hasCreateRequestValidationErrors,
  toCreateRequestPayload,
  validateCreateRequest
} from '@/features/requests/validation/create-request.schema';
import { ApiClientError } from '@/shared/lib/api-client';
import {
  Button,
  ErrorState,
  FilePicker,
  Input,
  LoadingSkeleton,
  Select,
  Textarea
} from '@/shared/ui';

const initialValues: CreateRequestFormValues = {
  title: '',
  description: '',
  locationId: '',
  reportedCategoryId: '',
  reportedPriorityId: ''
};

export function EmployeeCreateRequestPage() {
  const navigate = useNavigate();
  const locations = useLocations();
  const categories = useCategories();
  const priorities = usePriorities();
  const createMutation = useCreateRequest();
  const [values, setValues] = useState<CreateRequestFormValues>(initialValues);
  const [files, setFiles] = useState<File[]>([]);
  const [errors, setErrors] = useState<CreateRequestValidationErrors>({});
  const [formError, setFormError] = useState<string | undefined>();

  const isMasterDataLoading =
    locations.isLoading || categories.isLoading || priorities.isLoading;
  const isMasterDataError =
    locations.isError || categories.isError || priorities.isError;

  function updateValue(field: keyof CreateRequestFormValues, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = validateCreateRequest(values, files);
    setErrors(nextErrors);
    setFormError(undefined);

    if (hasCreateRequestValidationErrors(nextErrors)) {
      return;
    }

    try {
      const created = await createMutation.mutateAsync({
        payload: toCreateRequestPayload(values),
        files
      });

      navigate(`/employee/requests/${created.id}`, {
        state: {
          successMessage: `Request submitted with ticket ${created.ticketNo}`
        }
      });
    } catch (error) {
      if (error instanceof ApiClientError) {
        setErrors((current) => ({
          ...current,
          ...mapServerFieldError(error.details)
        }));
        setFormError(error.message);
        return;
      }

      setFormError('Request could not be submitted.');
    }
  }

  if (isMasterDataLoading) {
    return <LoadingSkeleton lines={8} />;
  }

  if (isMasterDataError) {
    return (
      <ErrorState
        action={
          <Button
            onClick={() => {
              void locations.refetch();
              void categories.refetch();
              void priorities.refetch();
            }}
            type="button"
          >
            Retry
          </Button>
        }
        description="Locations, categories, or priorities could not be loaded."
        title="Unable to load request form"
      />
    );
  }

  return (
    <section className="feature-page request-page">
      <div className="feature-page__header">
        <div>
          <p className="eyebrow">submit new repair request</p>
          <h2>New request</h2>
          <p>Provide enough detail for management to triage the issue quickly.</p>
        </div>
        <Link className="text-link" to="/employee/requests">
          Cancel
        </Link>
      </div>

      <form className="request-form" onSubmit={(event) => void handleSubmit(event)}>
        {formError ? <div className="auth-form__error">{formError}</div> : null}

        <Input
          errorText={errors.title}
          id="request-title"
          label="Request title / error summary *"
          onChange={(event) => updateValue('title', event.target.value)}
          placeholder="Broken electrical outlet, leaking faucet..."
          value={values.title}
        />

        <div className="form-grid form-grid--two">
          <Select
            errorText={errors.locationId}
            id="request-location"
            label="Specific location (floor/room) *"
            onChange={(event) => updateValue('locationId', event.target.value)}
            options={[
              { label: 'Select location...', value: '' },
              ...(locations.data ?? []).map((location) => ({
                label: `${location.roomCode} - ${location.roomName}`,
                value: location.id
              }))
            ]}
            value={values.locationId}
          />

          <Select
            errorText={errors.reportedCategoryId}
            id="request-category"
            label="Maintenance category"
            onChange={(event) =>
              updateValue('reportedCategoryId', event.target.value)
            }
            options={[
              { label: 'Select category...', value: '' },
              ...(categories.data ?? []).map((category) => ({
                label: category.name,
                value: category.id
              }))
            ]}
            value={values.reportedCategoryId}
          />
        </div>

        <Select
          errorText={errors.reportedPriorityId}
          id="request-priority"
          label="Priority hint"
          onChange={(event) => updateValue('reportedPriorityId', event.target.value)}
          options={[
            { label: 'Select priority...', value: '' },
            ...(priorities.data ?? []).map((priority) => ({
              label: priority.name,
              value: priority.id
            }))
          ]}
          value={values.reportedPriorityId}
        />

        <Textarea
          errorText={errors.description}
          id="request-description"
          label="Detailed description of condition"
          onChange={(event) => updateValue('description', event.target.value)}
          placeholder="Describe specifically so the technician can prepare tools..."
          value={values.description}
        />

        <FilePicker
          errorText={errors.files}
          files={files}
          onChange={(nextFiles) => {
            setFiles(nextFiles);
            setErrors((current) => ({ ...current, files: undefined }));
          }}
        />

        <Button isLoading={createMutation.isPending} type="submit">
          Submit request to management
        </Button>
      </form>
    </section>
  );
}

function mapServerFieldError(details: unknown): CreateRequestValidationErrors {
  const errors: CreateRequestValidationErrors = {};
  const field = extractField(details);

  if (field === 'payload.title') {
    errors.title = 'Title does not meet the server validation rules.';
  } else if (field === 'payload.locationId') {
    errors.locationId = 'Choose an available location.';
  } else if (field === 'payload.reportedCategoryId') {
    errors.reportedCategoryId = 'Choose an available category.';
  } else if (field === 'payload.reportedPriorityId') {
    errors.reportedPriorityId = 'Choose an available priority.';
  } else if (field === 'files') {
    errors.files = 'Check file type, count, and size.';
  }

  return errors;
}

function extractField(details: unknown) {
  if (
    typeof details === 'object' &&
    details !== null &&
    'field' in details &&
    typeof details.field === 'string'
  ) {
    return details.field;
  }

  if (Array.isArray(details)) {
    const first = details.find(
      (item) =>
        typeof item === 'object' &&
        item !== null &&
        'field' in item &&
        typeof item.field === 'string'
    );

    return first &&
      typeof first === 'object' &&
      'field' in first &&
      typeof first.field === 'string'
      ? first.field
      : undefined;
  }

  return undefined;
}
