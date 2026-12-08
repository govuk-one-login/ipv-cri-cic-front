module.exports = class PlaywrightDevPage {
  /**
   * @param {import('@playwright/test').Page} page
   */

  constructor(page) {
    this.page = page;
    this.path = "/confirm-details";
    this.pathNoPhotoId = "/confirm-details-no-photo-id";
    this.pathLowConfidence = "/confirm-details-hmrc-check";
    this.sessionState;
  }

  async isCurrentPage() {
    const { pathname } = new URL(this.page.url());
    return pathname === this.path;
  }

  async isCurrentPageNoPhotoID() {
    const { pathname } = new URL(this.page.url());
    return pathname === this.pathNoPhotoId;
  }

  async isCurrentPageLowConfidence() {
    const { pathname } = new URL(this.page.url());
    return pathname === this.pathLowConfidence;
  }

  async continue() {
    await this.page.getByTestId("confirm-details-continue-btn").click();
  }

  async setSessionState() {
    function timeout(ms) {
	    return new Promise(resolve => setTimeout(resolve, ms));
  }

    async function sleep(ms) {
      await timeout(ms);
    }
    console.log("-----------------> PAGE URL 1", this.page.url())
    await sleep(10000)
    console.log("-----------------> PAGE URL 2", this.page.url())
    console.log("-----------------> CUSTOM FE URL", process.env.CUSTOM_FE_URL)
    const url = await this.page.url().match(/state=([^&]*)/);
    console.log("-----------------> SET SESSION STATE URL", url)
    return url[1];
  }

  async setAuthCode() {
    const url = await this.page.url().match(/code=([^&]*)/);
    return url[1];
  }

  async back() {
    await this.page.click("#back");
  }

  async changeExpiryDate() {
    await this.expiryDateLink.click();
  }

  async changeIdType() {
    await this.idTypeLink.click();
  }

  get nameEntryLink() {
    return this.page.locator('[href*="/enter-name/edit"]');
  }

  async changeName() {
    await this.nameEntryLink.click();
  }

  get doBLink() {
    return this.page.locator('[href*="/enter-date-birth/edit"]');
  }

  async changeDoB() {
    await this.doBLink.click();
  }
  async checkWarning() {
    const warningText = await this.page
      .locator(".govuk-warning-text__assistive")
      .textContent();
    return warningText.trim();
  }
};
