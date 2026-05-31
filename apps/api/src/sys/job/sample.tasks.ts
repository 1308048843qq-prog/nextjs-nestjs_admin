import { Injectable, Logger } from "@nestjs/common";

@Injectable()
export class SampleTasks {
  private readonly logger = new Logger("SampleTasks");

  async noParams() {
    this.logger.log("Executing sample task [noParams] successfully.");
    return "Success (No params)";
  }

  async withParams(param: string) {
    this.logger.log(`Executing sample task [withParams] with param: ${param}`);
    return `Success (Param: ${param})`;
  }
}
