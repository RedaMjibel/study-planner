import express from "express";
import swaggerUi from "swagger-ui-express";
import { openapi } from "../docs/openapi";

const router = express.Router();

router.get("/openapi.json", (_req, res) => {
  res.json(openapi);
});
router.use(
  "/",
  swaggerUi.serve,
  swaggerUi.setup(openapi, { customSiteTitle: "Study Planner API", swaggerOptions: { docExpansion: "list", defaultModelsExpandDepth: 0 } })
);

export default router;
