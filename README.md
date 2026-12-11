serverless application designed to manage service requests for a computer repair business. Customers can submit service requests and upload pictures of their equipment. Administrators can retrieve, update, and delete service requests. The application also sends an email notification when a new request is submitted. The application was developed using the Serverless Framework and AWS. The long-term goal is to integrate the application into the business website.


The following diagram illustrates the architecture of the
Minotech Service Request System and how the different AWS
services communicate with one another.


![Application Architecture](docs/Flowchart%20Diagram.jpeg)

API Gateway receives incoming requests and directs them
to the appropriate Lambda function. The Lambda functions
communicate with DynamoDB, S3, SES, and SSM Parameter
Store depending on the operation being performed.
CloudWatch provides logging for all five Lambda functions.

Postman is currently used to interact with the application
until it is integrated into the business website.




Prerequisites:
AWS account, AWS CLI, NOde.js and NPM, Serverless Framework v4, Git, Postman

Instructions:
Install the required dependencies.

Configure an AWS CLI profile named awscred and authenticate with AWS (awslogin --profile awscred)

In AWS Systems Manager Parameter Store, create a SecureString parameter named: /minotech/dev/admin-api-key

Assign a securely generated API key to this parameter.

Verify the sender and recipient email addresses in Amazon SES and update the email environment variables in serverless.yml as necessary

Deploy the application: serverless deploy

The application is configured to deploy to the us-east-1 region


API Endpoints

POST - /requests - Create service Request
GET - /requests/{id} - Retrieve service request. - APi key requirred
PUT - /requests/{id} - Update request status. - APi key requirred
DELETE - /requests{id} Delete a service request - APi key requirred
POST - /requests/{id}/upload