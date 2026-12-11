
const { SSMClient, GetParameterCommand } = require("@aws-sdk/client-ssm");
const { timingSafeEqual } = require("crypto");

const ssm = new SSMClient({});

exports.authenticate = async (event) => {
  const providedKey = event.headers?.["x-api-key"];

  if (!providedKey) {
    return false;
  }

  const result = await ssm.send(new GetParameterCommand({
    Name: process.env.ADMIN_API_KEY_PARAMETER,
    WithDecryption: true
  }));

  const storedKey = result.Parameter.Value;

  const provided = Buffer.from(providedKey);
  const stored = Buffer.from(storedKey);

  return provided.length === stored.length &&
    timingSafeEqual(provided, stored);
};