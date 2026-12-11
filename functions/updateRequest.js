
const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
const { DynamoDBDocumentClient, UpdateCommand } = require("@aws-sdk/lib-dynamodb");
const { authenticate } = require("../utils/authenticate");
const client = new DynamoDBClient({});
const dynamodb = DynamoDBDocumentClient.from(client);

exports.updateRequest = async (event) => {
  try {
    if (!(await authenticate(event))) {
      return {
        statusCode: 401,
        body: JSON.stringify({
          message: "Unauthorized access."
        })
      };
    }
    const requestId = event.pathParameters?.id;
    const data = JSON.parse(event.body || "{}");

    const allowedStatuses = [
      "Submitted",
      "In Progress",
      "Completed",
      "Cancelled"
    ];

    if (!requestId || !allowedStatuses.includes(data.status)) {
      return {
        statusCode: 400,
        body: JSON.stringify({
          message: "Request ID and valid status are required."
        })
      };
    }

    const result = await dynamodb.send(new UpdateCommand({
      TableName: process.env.REQUESTS_TABLE,
      Key: {
        requestId: requestId
      },
      UpdateExpression: "SET #status = :status, updatedAt = :updatedAt",
      ExpressionAttributeNames: {
        "#status": "status"
      },
      ExpressionAttributeValues: {
        ":status": data.status,
        ":updatedAt": new Date().toISOString()
      },
      ConditionExpression: "attribute_exists(requestId)",
      ReturnValues: "ALL_NEW"
    }));

    return {
      statusCode: 200,
      body: JSON.stringify({
        message: "Service request updated successfully.",
        request: result.Attributes
      })
    };

  } catch (error) {
    if (error.name === "ConditionalCheckFailedException") {
      return {
        statusCode: 404,
        body: JSON.stringify({
          message: "Service request not found."
        })
      };
    }

    console.error("Error updating service request:", error);

    return {
      statusCode: 500,
      body: JSON.stringify({
        message: "Unable to update service request."
      })
    };
  }
};
