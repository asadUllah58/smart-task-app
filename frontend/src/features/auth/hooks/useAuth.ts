import { useMutation, useQuery } from "@apollo/client";
import { LOGIN, SIGNUP, ME } from "@/graphql/operations/auth";
import type {
  LoginData,
  LoginVars,
  SignupData,
  SignupVars,
  MeData,
} from "@/graphql/types";

export function useLogin() {
  return useMutation<LoginData, LoginVars>(LOGIN);
}

export function useSignup() {
  return useMutation<SignupData, SignupVars>(SIGNUP);
}

export function useMe() {
  return useQuery<MeData>(ME, {
    fetchPolicy: "network-only",
  });
}
