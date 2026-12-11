
const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
const { DynamoDBDocumentClient, GetCommand } = require("@aws-sdk/lib-dynamodb");
const { authenticate } = require("../utils/authenticate");

const client = new DynamoDBClient({});
const dynamodb = DynamoDBDocumentClient.from(client);

exports.getRequest = async (event) => {
  try {
    if (!(await authenticate(event))) {
      return {
        statusCode: 401,
        body: JSON.stringify({
          message: "Unauthorized access."
        })
      };
    }
    // Retrieve the request ID from the URL
    const requestId = event.pathParameters?.id;

    if (!requestId) {
      return {
        statusCode: 400,
        body: JSON.stringify({
          message: "Request ID is required."
        })
      };
    }

    // Retrieve the service request from DynamoDB
    const result = await dynamodb.send(new GetCommand({
      TableName: process.env.REQUESTS_TABLE,
      Key: {
        requestId: requestId
      }
    }));

    // Check if the request exists
    if (!result.Item) {
      return {
        statusCode: 404,
        body: JSON.stringify({
          message: "Service request not found."
        })
      };
    }

    // Return the service request
    return {
      statusCode: 200,
      body: JSON.stringify(result.Item)
    };

  } catch (error) {
    console.error("Error retrieving service request:", error);

    return {
      statusCode: 500,
      body: JSON.stringify({
        message: "Unable to retrieve service request."
      })
    };
  }
};
