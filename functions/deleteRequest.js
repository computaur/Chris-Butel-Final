
const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
const { DynamoDBDocumentClient, DeleteCommand } = require("@aws-sdk/lib-dynamodb");
const { authenticate } = require("../utils/authenticate");
const client = new DynamoDBClient({});
const dynamodb = DynamoDBDocumentClient.from(client);

exports.deleteRequest = async (event) => {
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

    if (!requestId) {
      return {
        statusCode: 400,
        body: JSON.stringify({
          message: "Request ID is required."
        })
      };
    }

    await dynamodb.send(new DeleteCommand({
      TableName: process.env.REQUESTS_TABLE,
      Key: {
        requestId: requestId
      },
      ConditionExpression: "attribute_exists(requestId)"
    }));

    return {
      statusCode: 200,
      body: JSON.stringify({
        message: "Service request deleted successfully.",
        requestId: requestId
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

    console.error("Error deleting service request:", error);

    return {
      statusCode: 500,
      body: JSON.stringify({
        message: "Unable to delete service request."
      })
    };
  }
};
