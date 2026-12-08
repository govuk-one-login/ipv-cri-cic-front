module.exports = class PlaywrightDevPage {
  /**
   * @param {import('@playwright/test').Page} page
   *
   */

  constructor(page) {
    this.page = page;
  }

  async goto(claim) {
    if (process.env.CUSTOM_FE_URL)
      claim.frontendURL = process.env.CUSTOM_FE_URL;
    
    console.log("--------------------------CLAIM FE URL!!!", claim.shared_claims)
    const postRequest = await fetch(process.env.IPV_STUB_URL + "start", 
      { 
        method: "POST", 
        body: JSON.stringify(claim)
      });
    console.log("POST REQ!!!", postRequest)
    const response = await postRequest.json()
    console.log("RESPONSE!!!", response)
    await this.page.goto(response.AuthorizeLocation);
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
