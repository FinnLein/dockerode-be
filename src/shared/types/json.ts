type JsonPrimitive = string | number | boolean | null;

type JsonValue = JsonPrimitive | JsonObject | JsonArray;

type JsonObject = {
  [key: string]: JsonValue;
};

type JsonArray = JsonValue[];

export type { JsonArray, JsonObject, JsonPrimitive, JsonValue };
