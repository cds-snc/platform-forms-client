import { vi, type Mock } from "vitest";
import { AccessControlError, authorization, getAbility, type UserAbility } from "@gcforms/auth";

type MockedAuthFunction = {
  [key: string]: Mock;
};

export const mockAuthorizationPass = (userId: string, email = "test.user@cds-snc.ca") => {
  const mockedAuth = authorization as unknown as MockedAuthFunction;
  for (const property in authorization) {
    if (typeof mockedAuth[property] === "function") {
      mockedAuth[property] = vi
        .fn()
        .mockImplementation(() => Promise.resolve({ user: { id: userId, email: email } }));
    }
  }
};

export const mockAuthorizationFail = (userId: string) => {
  mockGetAbility(userId);
  const mockedAuth = authorization as unknown as MockedAuthFunction;
  for (const property in authorization) {
    if (typeof mockedAuth[property] === "function") {
      mockedAuth[property] = vi
        .fn()
        .mockImplementation(() =>
          Promise.reject(new AccessControlError(userId, "AccessControlError"))
        );
    }
  }
};

export const mockGetAbility = (userID: string, email = "test.user@cds-snc.ca") => {
  const mockedAbility = vi.mocked(getAbility);
  mockedAbility.mockImplementation(() =>
    Promise.resolve({
      user: {
        id: userID,
        email,
      },
    } as UserAbility)
  );
};
