
const { S3Client, PutObjectCommand } = require("@aws-sdk/client-s3");
const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
const { DynamoDBDocumentClient, PutCommand } = require("@aws-sdk/lib-dynamodb");
const { randomUUID } = require("crypto");
const { SESClient, SendEmailCommand } = require("@aws-sdk/client-ses");
const s3 = new S3Client({});
const ses = new SESClient({});

const client = new DynamoDBClient({});
const dynamodb = DynamoDBDocumentClient.from(client);


exports.createRequest = async (event) => {
  try {
    const data = JSON.parse(event.body || "{}");

    // Check for required customer information
    if (
      !data.firstName ||
      !data.lastName ||
      !data.email ||
      !data.phone ||
      !data.serviceType ||
      !data.deviceType ||
      !data.description
    ) {
      return {
        statusCode: 400,
        body: JSON.stringify({
          message: "Required information is missing."
        })
      };
    }

    // Create the service request
    const request = {
      requestId: randomUUID(),
      firstName: data.firstName,
      lastName: data.lastName,
      email: data.email,
      phone: data.phone,
      serviceType: data.serviceType,
      deviceType: data.deviceType,
      model: data.model || "",
      description: data.description,
      status: "Submitted",
      createdAt: new Date().toISOString()
    };

    // Save the request to DynamoDB
    await dynamodb.send(new PutCommand({
      TableName: process.env.REQUESTS_TABLE,
      Item: request
    }));
    // Save a copy of the original submission to S3
     await s3.send(new PutObjectCommand({
      Bucket: process.env.ATTACHMENTS_BUCKET,
      Key: `requests/${request.requestId}/original-submission.json`,
      Body: JSON.stringify(request, null, 2),
      ContentType: "application/json"
    }));

    // Send email notification
    try {
console.log("Attempting to send SES email");
console.log("Sender:", process.env.SES_SENDER_EMAIL);
console.log("Recipient:", process.env.SES_RECIPIENT_EMAIL);
      const emailResult = await ses.send(new SendEmailCommand({
        Source: process.env.SES_SENDER_EMAIL,
        Destination: {
          ToAddresses: [process.env.SES_RECIPIENT_EMAIL]
        },
        Message: {
          Subject: {
            Data: "New Service Request"
          },
          Body: {
            Text: {
              Data: `
A new service request has been submitted.

Request ID: ${request.requestId}
Customer: ${request.firstName} ${request.lastName}
Email: ${request.email}
Phone: ${request.phone}
Service Type: ${request.serviceType}
Device Type: ${request.deviceType}
Model: ${request.model}
Description: ${request.description}
Status: ${request.status}
Submitted: ${request.createdAt}
              `
            }
          }
        }
      }));
      console.log("SES email sent successfully:", emailResult.MessageId);
    } catch (emailError) {
      console.error("Error sending notification:", emailError);
    }

    return {
      statusCode: 201,
      body: JSON.stringify({
        message: "Service request submitted successfully.",
        requestId: request.requestId
      })
    };

  } catch (error) {
    console.error("Error creating service request:", error);

    return {
      statusCode: 500,
      body: JSON.stringify({
        message: "Unable to create service request."
      })
    };
  }
};
