import { Responses } from "@fillerLib/types";
import { InvokeCommand } from "@aws-sdk/client-lambda";
import { SubmissionLambdaInvocationError } from "../client/exceptions";
import { lambdaClient } from "@fillerLib/integration/awsServicesConnector";
import { logMessage } from "@fillerLib/logger";
import { SignedURLMap } from "@fillerLib/types";

export const invokeSubmissionLambda = async (
  formID: string,
  fields: Responses,
  language: string,
  securityAttribute: string,
  version?: number,
  fileChecksums?: Record<string, string>,
  notificationId?: string
): Promise<{
  submissionId: string;
  fileURLMap?: SignedURLMap;
}> => {
  try {
    const payload = {
      formID,
      language,
      responses: fields,
      securityAttribute,
      ...(version && { version }),
      ...(fileChecksums && Object.keys(fileChecksums).length > 0 && { fileChecksums }),
      ...(notificationId && { notificationId }),
    };

    const lambdaInvokeResponse = await lambdaClient.send(
      new InvokeCommand({
        FunctionName: "Submission",
        Payload: JSON.stringify(payload),
      })
    );

    if (lambdaInvokeResponse.StatusCode !== 200 || lambdaInvokeResponse.FunctionError) {
      // If `FunctionError` is defined then the `Payload` is an Error object
      throw new Error(
        `Submission lambda execution failure. Reason: ${lambdaInvokeResponse.Payload?.transformToString()}`
      );
    }

    const { submissionId, fileURLMap } = JSON.parse(
      lambdaInvokeResponse.Payload?.transformToString() ?? "{}"
    ) as { submissionId?: string; fileURLMap?: SignedURLMap };

    if (submissionId !== undefined) {
      return { submissionId, fileURLMap };
    } else {
      throw new Error(
        `Unexpected Submission lambda processing result: ${lambdaInvokeResponse.Payload?.transformToString()}`
      );
    }
  } catch (error) {
    logMessage.error((error as Error).message);
    throw new SubmissionLambdaInvocationError();
  }
};
