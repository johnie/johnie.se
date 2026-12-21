import { createRouter } from "@tanstack/react-router";

import { ErrorPage } from "@/components/error-page";

import { routeTree } from "./routeTree.gen";

export const getRouter = () =>
  createRouter({
    defaultErrorComponent: ErrorPage,
    defaultPreload: "intent",
    routeTree,
    scrollRestoration: true,
  });
