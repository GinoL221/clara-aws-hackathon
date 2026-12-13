import type { APIGatewayProxyEventV2, APIGatewayProxyStructuredResultV2 } from "aws-lambda";
import { handleApiRequest } from "./router.js";

/**
 * AWS Lambda entry point for API Gateway HTTP API v2.
 */
export async function handler(
  event: APIGatewayProxyEventV2
): Promise<APIGatewayProxyStructuredResultV2> {
  const body =
    event.body && event.isBase64Encoded
      ? Buffer.from(event.body, "base64").toString("utf8")
      : (event.body ?? null);

  return handleApiRequest({
    method: event.requestContext?.http?.method ?? "GET",
    path: event.rawPath ?? "/",
    body
  });
}
