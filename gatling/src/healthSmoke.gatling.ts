import {
  atOnceUsers,
  bodyString,
  getEnvironmentVariable,
  global,
  scenario,
  simulation,
} from "@gatling.io/core";
import { http, status } from "@gatling.io/http";

const MAX_RESPONSE_TIME_MS = 2000;

export default simulation((setUp) => {
  const baseUrl = getEnvironmentVariable("BASE_URL", "http://localhost:3001");

  const health = scenario("Health endpoint").exec(
    http("GET /health")
      .get("/health")
      .check(status().is(200), bodyString().is("Healthy")),
  );

  setUp(health.injectOpen(atOnceUsers(1)))
    .protocols(http.baseUrl(baseUrl))
    .assertions(
      global().failedRequests().count().is(0),
      global().responseTime().max().lt(MAX_RESPONSE_TIME_MS),
    );
});
