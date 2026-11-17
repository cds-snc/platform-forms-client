"use server";
import { listAllSubmissions, submissionTypeExists } from "@lib/vault";
import { AuthenticatedAction } from "@lib/actions";
import { VaultStatus, StartFromExclusiveResponse, VaultSubmissionOverview } from "@lib/types";
import { ServerActionError } from "@lib/types/form-builder-types";
import { traceFunction } from "@lib/otel";
import { isResponseId } from "@lib/validation/validation";

export const newResponsesExist = AuthenticatedAction(async (_, formId: string) => {
  try {
    return submissionTypeExists(formId, VaultStatus.NEW);
  } catch (error) {
    // Throw sanitized error back to client
    return { error: "There was an error. Please try again later." } as ServerActionError;
  }
});

export const fetchNewSubmissions = AuthenticatedAction(
  async (
    _,
    {
      formId,
      lastKey,
    }: {
      formId: string;
      lastKey: StartFromExclusiveResponse | null;
    }
  ): Promise<
    | {
        submissions: VaultSubmissionOverview[];
        startFromExclusiveResponse?: StartFromExclusiveResponse;
      }
    | ServerActionError
  > => {
    return traceFunction("fetchNewSubmissions", async () => {
      try {
        if (!formId) {
          return {
            submissions: [] as VaultSubmissionOverview[],
          };
        }

        let startFromExclusiveResponse: StartFromExclusiveResponse | undefined = undefined;

        // build up startFromExclusiveResponse from lastKey url param
        if (lastKey) {
          // Make sure both components of lastKey are valid
          if (
            isResponseId(lastKey.name) &&
            isNaN(new Date(Number(lastKey.createdAt)).getTime()) === false
          ) {
            startFromExclusiveResponse = {
              name: lastKey.name,
              status: VaultStatus.NEW,
              createdAt: lastKey.createdAt,
            };
          }
        }

        const { submissions, startFromExclusiveResponse: nextStartFromExclusiveResponse } =
          await listAllSubmissions(formId, VaultStatus.NEW, undefined, startFromExclusiveResponse);

        return {
          submissions,
          startFromExclusiveResponse: nextStartFromExclusiveResponse,
        };
      } catch (e) {
        return { error: `Error fetching submissions for form ${formId}` } as ServerActionError;
      }
    });
  }
);
