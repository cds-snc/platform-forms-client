import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient } from "@aws-sdk/lib-dynamodb";
import { LambdaClient } from "@aws-sdk/client-lambda";
import { SQSClient } from "@aws-sdk/client-sqs";

const globalConfig = {
  region: process.env.AWS_REGION ?? "ca-central-1",
};

export const dynamoDBDocumentClient = DynamoDBDocumentClient.from(
  new DynamoDBClient({
    ...globalConfig,
    // SDK retries use exponential backoff with jitter by default
    maxAttempts: 15,
  })
);

export const lambdaClient = new LambdaClient({
  ...globalConfig,
  retryMode: "standard",
});

export const sqsClient = new SQSClient({
  ...globalConfig,
});
