module.exports = class PlaywrightDevPage {
  /**
   * @param {import('@playwright/test').Page} page
   *
   */

  constructor(page) {
    this.page = page;
  }

  async goto(claim) {
    const axios = require("axios");

    if (process.env.CUSTOM_FE_URL) 
      claim.frontendURL = process.env.CUSTOM_FE_URL;
    
    console.log("--------------------------CLAIM FE URL!!!", claim.frontendURL)
    const postRequest = await axios.post(process.env.IPV_STUB_URL + "start", claim);
    console.log("------------------------POST REQUEST DATA", postRequest.data)
    await this.page.goto(postRequest.data.AuthorizeLocation);
  }

  isRelyingPartyServer() {
    return new URL(this.page.url()).origin === "http://example.net";
  }

  hasSuccessQueryParams() {
    const { searchParams } = new URL(this.page.url());

    return (
      searchParams.get("client_id") === "standalone" &&
      searchParams.get("state") === "sT@t3" &&
      searchParams.get("code") === "FACEFEED"
    );
  }

  hasErrorQueryParams() {
    const { searchParams } = new URL(this.page.url());

    return (
      searchParams.get("error") === "server_error" &&
      searchParams.get("error_description") === "gateway"
    );
  }
};
