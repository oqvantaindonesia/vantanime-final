"use client";

import React, { useRef } from "react";
import Container from "@/components/container";
import Avatar from "@/components/common/avatar";
import { useAuthStore } from "@/store/auth-store";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useParams } from "next/navigation";
import { pb } from "@/lib/pocketbase";
import { toast } from "sonner";
import AnimeLists from "./components/anime-lists";
import ActivityProgression from "./components/activity-progression";
import Loading from "@/app/loading";
import AnilistImport from "./components/anilist-import";
import { useQuery } from "@tanstack/react-query";
import { Camera, UserX } from "lucide-react";

export type TargetProfileUser = {
  id: string;
  username: string;
  avatar: string;
  collectionId: string;
  collectionName: string;
  created: string;
};

function ProfilePage() {
  const params = useParams();
  const rawUsername = params?.username as string;
  const username = rawUsername ? decodeURIComponent(rawUsername) : "";

  const { auth, setAuth } = useAuthStore();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Fetch target user profile by username
  const {
    data: targetUser,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["PUBLIC_PROFILE_USER", username],
    queryFn: async (): Promise<TargetProfileUser> => {
      const record = await pb
        .collection("users")
        .getFirstListItem(`username = "${username}"`, {
          requestKey: null,
        });

      return {
        id: record.id,
        username: record.username,
        avatar: record.avatar,
        collectionId: record.collectionId,
        collectionName: record.collectionName,
        created: record.created,
      };
    },
    enabled: !!username,
    staleTime: 1000 * 60 * 5, // 5 mins cache
    refetchOnWindowFocus: false,
  });

  const isOwner = !!(auth?.id && targetUser?.id && auth.id === targetUser.id);

  const handleFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    if (!isOwner || !auth) return;
    const file = event.target.files?.[0];
    if (file) {
      try {
        const res = await pb.collection("users").update(auth.id, {
          avatar: file,
        });

        if (res) {
          setAuth({ ...auth, avatar: res.avatar });
          toast.success("Avatar updated successfully", {
            style: { background: "green" },
          });
        }
      } catch (err: any) {
        toast.error(err?.message || "Failed to update avatar", {
          style: { background: "red" },
        });
      }
    }
  };

  if (isLoading) {
    return <Loading />;
  }

  if (isError || !targetUser) {
    return (
      <Container className="min-h-[70vh] mt-24 flex flex-col items-center justify-center text-center">
        <UserX className="h-16 w-16 text-slate-600 mb-4" />
        <h2 className="text-2xl font-bold text-white mb-2">Profil tidak ditemukan</h2>
        <p className="text-sm text-gray-400 mb-6">
          Akun &quot;{username}&quot; tidak ada atau sudah dihapus.
        </p>
      </Container>
    );
  }

  return (
    <>
      <div className="v-cover" aria-hidden>
        <svg viewBox="-60 -36 120 72">
          <ellipse rx="54" ry="19" transform="rotate(-20)" pathLength={100} />
        </svg>
      </div>

      <Container className="relative -mt-24 min-h-[70vh] space-y-6 md:-mt-28">
        <div className="v-deal flex items-center gap-4 rounded-2xl bg-card p-4 md:gap-6 md:p-6">
          <div className="group relative shrink-0 overflow-hidden rounded-full">
            <Avatar
              className="h-20 w-20 cursor-pointer md:h-28 md:w-28"
              username={targetUser.username}
              url={targetUser.avatar}
              collectionID={targetUser.collectionId}
              id={targetUser.id}
              onClick={() => {
                if (isOwner && fileInputRef.current) {
                  fileInputRef.current.click();
                }
              }}
            />
            {isOwner && (
              <div
                onClick={() => fileInputRef.current?.click()}
                className="absolute inset-0 flex cursor-pointer select-none items-center justify-center bg-black/60 opacity-0 transition-opacity group-hover:opacity-100"
              >
                <Camera className="size-7 text-white" />
              </div>
            )}
          </div>

          {isOwner && (
            <input
              type="file"
              ref={fileInputRef}
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />
          )}

          <div className="min-w-0 flex-1">
            <h1 className="v-title truncate text-2xl text-white md:text-4xl">{targetUser.username}</h1>
            <p className="mt-1 text-sm text-[#f2b45c]">
              Gabung{" "}
              {new Date(targetUser.created).toLocaleDateString("id-ID", { month: "long", year: "numeric" })}
            </p>
          </div>
        </div>

        {/* User Activity & Lists Section */}
        <div className="w-full">
          <div className="w-full">
            {isOwner && (
              <div className="mb-3 flex items-center justify-between gap-3">
                <h2 className="v-title text-xl text-white md:text-3xl">Library</h2>
                <AnilistImport />
              </div>
            )}

            <Tabs defaultValue="watching" className="w-full">
              <TabsList className="no-scrollbar flex w-full justify-start overflow-x-auto">
                <TabsTrigger value="watching">Ditonton</TabsTrigger>
                <TabsTrigger value="plan-to-watch">Mau Ditonton</TabsTrigger>
                <TabsTrigger value="on-hold">Ditunda</TabsTrigger>
                <TabsTrigger value="completed">Tamat</TabsTrigger>
                <TabsTrigger value="dropped">Berhenti</TabsTrigger>
              </TabsList>

              <TabsContent value="watching" className="mt-4">
                <AnimeLists status="watching" userId={targetUser.id} />
              </TabsContent>
              <TabsContent value="plan-to-watch" className="mt-4">
                <AnimeLists status="plan to watch" userId={targetUser.id} />
              </TabsContent>
              <TabsContent value="on-hold" className="mt-4">
                <AnimeLists status="on hold" userId={targetUser.id} />
              </TabsContent>
              <TabsContent value="completed" className="mt-4">
                <AnimeLists status="completed" userId={targetUser.id} />
              </TabsContent>
              <TabsContent value="dropped" className="mt-4">
                <AnimeLists status="dropped" userId={targetUser.id} />
              </TabsContent>
            </Tabs>
          </div>

          <div className="my-10">
            <ActivityProgression targetUser={targetUser} />
          </div>
        </div>
      </Container>
    </>
  );
}

export default ProfilePage;
