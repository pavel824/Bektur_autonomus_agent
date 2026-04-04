---
id: typescript-guide
name: TypeScript Guide
description: TypeScript best practices and patterns
---

# TypeScript Guide

## Basic Types
```typescript
let name: string = "John";
let age: number = 30;
let active: boolean = true;
let items: string[] = ["a", "b", "c"];
let generic: Array<number> = [1, 2, 3];
```

## Interfaces
```typescript
interface User {
  name: string;
  age: number;
  email?: string;  // Optional
  readonly id: number;  // Read-only
}
```

## Classes
```typescript
class Animal {
  name: string;
  
  constructor(name: string) {
    this.name = name;
  }
  
  speak() {
    console.log(`${this.name} makes a sound`);
  }
}
```

## Generics
```typescript
function identity<T>(arg: T): T {
  return arg;
}

let output = identity<string>("myString");
```

## Union Types
```typescript
let value: string | number;
value = "hello";  // OK
value = 42;       // OK
```

## Type Guards
```typescript
function isString(value: unknown): value is string {
  return typeof value === 'string';
}
```

## Async/Await
```typescript
async function fetchData(url: string): Promise<Data> {
  const response = await fetch(url);
  return response.json();
}
```
