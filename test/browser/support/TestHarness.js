const CIC_CRI_AUTH_CODE_ISSUED_SCHEMA = require("../support/CIC_CRI_AUTH_CODE_ISSUED_SCHEMA.json");
const CIC_CRI_END_SCHEMA = require("../support/CIC_CRI_END_SCHEMA.json");
const CIC_CRI_START_BANK_ACCOUNT_SCHEMA = require("../support/CIC_CRI_START_BANK_ACCOUNT_SCHEMA.json");
const CIC_CRI_START_LOW_CONFIDENCE_SCHEMA = require("../support/CIC_CRI_START_LOW_CONFIDENCE_SCHEMA.json");
const CIC_CRI_START_SCHEMA = require("../support/CIC_CRI_START_SCHEMA.json");
const CIC_CRI_VC_ISSUED_SCHEMA = require("../support/CIC_CRI_VC_ISSUED_SCHEMA.json");

const { createSignedFetcher } = require("aws-sigv4-fetch");
const { fromNodeProviderChain } = require("@aws-sdk/credential-providers");

const { unmarshall } = require("@aws-sdk/util-dynamodb");
const { XMLParser } = require("fast-xml-parser");
const { expect } = require("chai");
const Ajv = require("ajv").default;
const AjvFormats = require("ajv-formats");
const ajv = new Ajv({ strictTuples: false });
ajv.addSchema(
  CIC_CRI_AUTH_CODE_ISSUED_SCHEMA,
  "CIC_CRI_AUTH_CODE_ISSUED_SCHEMA",
);
ajv.addSchema(CIC_CRI_END_SCHEMA, "CIC_CRI_END_SCHEMA");
ajv.addSchema(
  CIC_CRI_START_BANK_ACCOUNT_SCHEMA,
  "CIC_CRI_START_BANK_ACCOUNT_SCHEMA",
);
ajv.addSchema(
  CIC_CRI_START_LOW_CONFIDENCE_SCHEMA,
  "CIC_CRI_START_LOW_CONFIDENCE_SCHEMA",
);
ajv.addSchema(CIC_CRI_START_SCHEMA, "CIC_CRI_START_SCHEMA");
ajv.addSchema(CIC_CRI_VC_ISSUED_SCHEMA, "CIC_CRI_VC_ISSUED_SCHEMA");
AjvFormats(ajv);

module.exports = class TestHarness {
  constructor(baseUrl = process.env["TEST_HARNESS_URL"]) {
    this.baseUrl = baseUrl;
    this.signedFetch = createSignedFetcher({
      service: "execute-api",
      region: "eu-west-2",
      credentials: fromNodeProviderChain({
        timeout: 1000,
        maxRetries: 0,
      }),
    });
  }

  async getSession(sessionId) {
    try {
      const getItemResponse = await this.signedFetch(
        `${this.baseUrl}/getRecordBySessionId/` +
          process.env["SESSION_TABLE"] +
          "/" +
          sessionId,
      );
      const parsedResponse = await getItemResponse.json();
      return unmarshall(parsedResponse.Item);
    } catch (error) {
      return error;
    }
  }

  async getSessionByAuthCode(authCode) {
    try {
      const getItemResponse = await this.signedFetch(
        `${this.baseUrl}/getSessionByAuthCode/` +
          process.env["SESSION_TABLE"] +
          "/" +
          authCode,
      );
      const parsedResponse = await getItemResponse.json();
      return unmarshall(parsedResponse.Items[0]);
    } catch (error) {
      console.log(error);
      return error;
    }
  }

  async getSqsEventList(folder, prefix, txmaEventSize) {
    let keys;
    let keyList;
    let i;
    do {
      const listObjectsResponse = await this.signedFetch(
        `${this.baseUrl}/bucket/?prefix=${encodeURIComponent(folder + prefix)}`,
      );
      const listObjectsResponseText = await listObjectsResponse.text();

      const xmlParser = new XMLParser();
      const listObjectsParsedResponse = xmlParser.parse(
        listObjectsResponseText,
      );

      if (!listObjectsParsedResponse?.ListBucketResult?.Contents) {
        return undefined;
      }
      keys = listObjectsParsedResponse?.ListBucketResult?.Contents;
      console.log(listObjectsParsedResponse?.ListBucketResult?.Contents);
      keyList = [];
      for (i = 0; i < keys.length; i++) {
        keyList.push(
          listObjectsParsedResponse?.ListBucketResult?.Contents.at(i).Key,
        );
      }
    } while (keys.length < txmaEventSize);
    return keyList;
  }

  async getTxMAEventData(keyList) {
    let obj = {};
    let i;
    for (i = 0; i < keyList.length; i++) {
      const txmaEventBody = await this.signedFetch(
        `${this.baseUrl}/object/` + keyList[i],
        {},
      );
      const txmaEventBodyJson = await txmaEventBody.json();
      const eventName = txmaEventBodyJson.event_name;
      obj[eventName] = txmaEventBodyJson;
    }
    return obj;
  }

  async validateTxMAEventData(allTxmaEventBodies, eventName, schemaName) {
    const currentEventBody = allTxmaEventBodies[eventName];

    if (currentEventBody?.event_name) {
      try {
        const validate = ajv.getSchema(schemaName);
        if (validate) {
          expect(validate(currentEventBody)).to.be.true;
        } else {
          throw new Error(`Could not find schema ${schemaName}`);
        }
      } catch (error) {
        console.error(`Error validating ${eventName} event`, error);
        throw error;
      }
    } else {
      throw new Error(
        `No event found in the test harness for ${eventName} event`,
      );
    }
  }
};
