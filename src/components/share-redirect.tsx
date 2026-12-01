"use client";
import { useEffect } from "react";
/** Old share links pointed at the home page (#b=…); forward them to the read-only share view. */
export function ShareRedirect() { useEffect(() => { if (window.location.hash.startsWith("#b=")) window.location.replace(`/share/${window.location.hash}`); }, []); return null; }
