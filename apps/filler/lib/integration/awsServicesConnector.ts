import { LambdaClient } from "@aws-sdk/client-lambda";

export const lambdaClient = new LambdaClient({
  region: process.env.AWS_REGION ?? "ca-central-1",
  retryMode: "standard",
});
