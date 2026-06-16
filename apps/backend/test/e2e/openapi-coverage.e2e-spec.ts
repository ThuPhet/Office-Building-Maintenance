import { RequestMethod, type Type } from '@nestjs/common';
import { METHOD_METADATA, PATH_METADATA } from '@nestjs/common/constants';
import { Test } from '@nestjs/testing';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';

import { AppModule } from '../../src/app.module';

interface OpenApiDocument {
  paths: Record<string, Record<string, unknown>>;
}

interface ControllerWrapper {
  metatype?: Type<unknown>;
}

interface ModuleRefLike {
  controllers: Map<string, ControllerWrapper>;
}

interface TestingModuleWithContainer {
  container: {
    getModules(): Map<string, ModuleRefLike>;
  };
}

const methodNameByRequestMethod: Partial<Record<RequestMethod, string>> = {
  [RequestMethod.GET]: 'get',
  [RequestMethod.POST]: 'post',
  [RequestMethod.PATCH]: 'patch',
  [RequestMethod.PUT]: 'put',
  [RequestMethod.DELETE]: 'delete'
};

describe('OpenAPI coverage', () => {
  it('documents every NestJS controller route', async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule]
    }).compile();

    const openApi = readOpenApi();
    const routes = collectControllerRoutes(
      moduleFixture as unknown as TestingModuleWithContainer
    );
    const missing = routes.filter(
      (route) => !openApi.paths[route.path]?.[route.method]
    );

    await moduleFixture.close();

    expect(missing).toEqual([]);
  });
});

function readOpenApi() {
  const yamlPath = path.resolve(
    __dirname,
    '../../../../docs/api/openapi.yaml'
  );

  return parse(readFileSync(yamlPath, 'utf8')) as OpenApiDocument;
}

function collectControllerRoutes(testingModule: TestingModuleWithContainer) {
  const routes: Array<{ method: string; path: string }> = [];

  for (const moduleRef of testingModule.container.getModules().values()) {
    for (const wrapper of moduleRef.controllers.values()) {
      const controller = wrapper.metatype;

      if (!controller) {
        continue;
      }

      const controllerPaths = toPathList(
        Reflect.getMetadata(PATH_METADATA, controller)
      );
      const prototype = controller.prototype as Record<string, unknown>;

      for (const propertyName of Object.getOwnPropertyNames(prototype)) {
        if (propertyName === 'constructor') {
          continue;
        }

        const handler = prototype[propertyName];

        if (typeof handler !== 'function') {
          continue;
        }

        const requestMethod = Reflect.getMetadata(
          METHOD_METADATA,
          handler
        ) as RequestMethod | undefined;
        const method = requestMethod !== undefined
          ? methodNameByRequestMethod[requestMethod]
          : undefined;

        if (!method) {
          continue;
        }

        const methodPaths = toPathList(Reflect.getMetadata(PATH_METADATA, handler));

        for (const controllerPath of controllerPaths) {
          for (const methodPath of methodPaths) {
            routes.push({
              method,
              path: normalizeRoutePath(controllerPath, methodPath)
            });
          }
        }
      }
    }
  }

  return routes.sort((left, right) =>
    `${left.method} ${left.path}`.localeCompare(`${right.method} ${right.path}`)
  );
}

function toPathList(value: unknown) {
  if (Array.isArray(value)) {
    return value.map((item) => String(item));
  }

  if (value === undefined || value === null || value === '') {
    return [''];
  }

  return [String(value)];
}

function normalizeRoutePath(controllerPath: string, methodPath: string) {
  const joined = [controllerPath, methodPath]
    .filter(Boolean)
    .join('/')
    .replace(/\/+/g, '/')
    .replace(/^\/|\/$/g, '')
    .replace(/:([A-Za-z0-9_]+)/g, '{$1}');

  return `/api/v1/${joined}`;
}
