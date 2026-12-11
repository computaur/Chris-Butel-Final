
const { S3Client, PutObjectCommand } = require("@aws-sdk/client-s3");
const { getSignedUrl } = require("@aws-sdk/s3-request-presigner");
const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
const { DynamoDBDocumentClient, GetCommand } = require("@aws-sdk/lib-dynamodb");
const { randomUUID } = require("crypto");

const s3 = new S3Client({});
const dynamodb = DynamoDBDocumentClient.from(new DynamoDBClient({}));

exports.uploadAttachment = async (event) => {
  try {
    const requestId = event.pathParameters?.id;
    const data = JSON.parse(event.body || "{}");

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp"
    ];

    if (!requestId || !data.fileName ||
        !allowedTypes.includes(data.contentType)) {
      return {
        statusCode: 400,
        body: JSON.stringify({
          message: "Request ID, file name and valid image type are required."
        })
      };
    }

    // Verify that the service request exists
    const result = await dynamodb.send(new GetCommand({
      TableName: process.env.REQUESTS_TABLE,
      Key: {
        requestId: requestId
      }
    }));

    if (!result.Item) {
      return {
        statusCode: 404,
        body: JSON.stringify({
          message: "Service request not found."
        })
      };
    }

    // Generate a unique file name
    const safeFileName = data.fileName.replace(/[^a-zA-Z0-9._-]/g, "_");

    const fileKey =
      `requests/${requestId}/attachments/${randomUUID()}-${safeFileName}`;

    // Generate the temporary upload URL
    const command = new PutObjectCommand({
      Bucket: process.env.ATTACHMENTS_BUCKET,
      Key: fileKey,
      ContentType: data.contentType
    });

    const uploadUrl = await getSignedUrl(s3, command, {
      expiresIn: 300
    });

    return {
      statusCode: 200,
      body: JSON.stringify({
        message: "Upload URL generated successfully.",
        uploadUrl: uploadUrl,
        fileKey: fileKey,
        expiresIn: 300
      })
    };

  } catch (error) {
    console.error("Error generating upload URL:", error);

    return {
      statusCode: 500,
      body: JSON.stringify({
        message: "Unable to generate upload URL."
      })
    };
  }
};
