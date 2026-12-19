"use client";

import React, { useState, useEffect, useCallback } from "react";
import Frame from "@/components/admin/Frame/Frame";
import PlannerNav from "@/components/admin/planner/PlannerNav";
import KeywordTable from "@/components/admin/planner/KeywordTable";
import { apiRequest } from "@/components/admin/api";
import { PageHeader } from "@/components/admin/ui";

export default function KeywordPlannerPage() {
  const [keywords, setKeywords] = useState([]);
  const [clusters, setClusters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [teamUsers, setTeamUsers] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);

  const fetchUsers = useCallback(async () => {
    try {
      const res = await apiRequest("/users");
      if (res?.data || res?.users) {
        setTeamUsers(res.data || res.users || []);
      }
    } catch {
      // Optional user list fallback
    }
  }, []);

  const fetchMe = useCallback(async () => {
    try {
      const res = await apiRequest("/me");
      if (res?.user || res?.data) {
        setCurrentUser(res.user || res.data);
      }
    } catch {
      // Optional session fallback
    }
  }, []);

  const fetchKeywords = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const res = await apiRequest("/planner/keywords");
      if (res?.keywords) {
        setKeywords(res.keywords);
      }
      if (res?.clusters) {
        setClusters(res.clusters);
      }
    } catch (err) {
      setError(err.message || "Failed to fetch keywords.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const id = window.setTimeout(() => {
      fetchUsers();
      fetchMe();
    }, 0);
    return () => window.clearTimeout(id);
  }, [fetchUsers, fetchMe]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      fetchKeywords();
    }, 0);
    return () => window.clearTimeout(id);
  }, [fetchKeywords]);

  return (
    <Frame>
      <PageHeader
        title="Keywords & Topic Clusters"
        description="Research keywords, organize topical clusters, and schedule editorial tasks."
        meta={`${keywords.length} keywords`}
        toolbar={<PlannerNav />}
      />

      <div className="mx-auto max-w-[1440px] space-y-5 p-4 sm:p-6">
        <KeywordTable
          keywords={keywords}
          clusters={clusters}
          loading={loading}
          error={error}
          teamUsers={teamUsers}
          onRefresh={fetchKeywords}
          currentUserRole={currentUser?.role}
        />
      </div>
    </Frame>
  );
}