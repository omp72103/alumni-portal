"use client"

import { useEffect, useState } from "react"
import { createClient } from "@/lib/supabase/client"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  ChevronDown,
  ChevronUp,
  Calendar,
  Clock,
} from "lucide-react"

interface Announcement {
  id: string
  title: string
  message: string
  priority: string
  expires_at: string | null
  created_at: string
  is_active: boolean
}

export default function AnnouncementsPage() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [filter, setFilter] = useState<string>("all")
  const [expandedIds, setExpandedIds] = useState<string[]>([])
  const supabase = createClient()

  useEffect(() => {
    loadAnnouncements()
  }, [])

  const loadAnnouncements = async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const now = new Date().toISOString()

    const { data } = await supabase
      .from("announcements")
      .select("*")
      .eq("is_active", true)
      .or(`expires_at.is.null,expires_at.gt.${now}`)
      .order("created_at", { ascending: false })

    setAnnouncements(data || [])
    setLoading(false)
  }

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) =>
      prev.includes(id)
        ? prev.filter((i) => i !== id)
        : [...prev, id]
    )
  }

  const filtered = announcements.filter((a) => {
    if (filter !== "all" && a.priority !== filter) return false

    if (
      search &&
      !a.title.toLowerCase().includes(search.toLowerCase()) &&
      !a.message.toLowerCase().includes(search.toLowerCase())
    )
      return false

    const expired =
      a.expires_at && new Date(a.expires_at) < new Date()

    return !expired
  })

  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case "urgent":
        return "border border-black text-black"
      case "high":
        return "border border-gray-700 text-gray-800"
      case "normal":
        return "border border-gray-400 text-gray-700"
      default:
        return "border border-gray-300 text-gray-600"
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin h-8 w-8 border-2 border-black border-t-transparent rounded-full"></div>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto px-6 py-10">

      {/* HEADER */}
      <div className="flex flex-col md:flex-row justify-between items-center mb-8 gap-4">
        <div>
          <h1 className="text-4xl font-semibold tracking-tight">
            Announcements
          </h1>
          <p className="text-gray-500 text-sm mt-1">
            Official notices and updates from college
          </p>
        </div>

        <Link href="/protected/dashboard">
          <Button variant="outline">
            ← Dashboard
          </Button>
        </Link>
      </div>

      {/* SEARCH + FILTER */}
      <div className="flex flex-col md:flex-row gap-4 mb-8">

        <Input
          placeholder="Search announcements..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="h-11"
        />

        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="h-11 border rounded-md px-3 text-sm"
        >
          <option value="all">All</option>
          <option value="urgent">Urgent</option>
          <option value="high">High</option>
          <option value="normal">Normal</option>
          <option value="low">Low</option>
        </select>
      </div>

      {/* EMPTY */}
      {filtered.length === 0 && (
        <Card className="text-center py-12">
          <CardContent>
            <p className="text-gray-500">
              No announcements found
            </p>
          </CardContent>
        </Card>
      )}

      {/* LIST */}
      <div className="space-y-5">

        {filtered.map((a) => {
          const expanded = expandedIds.includes(a.id)

          return (
            <Card
              key={a.id}
              className="border hover:shadow-md transition cursor-pointer"
              onClick={() => toggleExpand(a.id)}
            >
              <CardHeader>

                <div className="flex justify-between items-start gap-4">

                  {/* LEFT */}
                  <div className="flex-1">

                    <CardTitle className="text-xl font-semibold">
                      {a.title}
                    </CardTitle>

                    <CardDescription className="flex items-center gap-4 mt-2 text-xs">

                      <span className="flex items-center gap-1">
                        <Calendar size={14} />
                        {new Date(a.created_at).toLocaleDateString()}
                      </span>

                      <span className="flex items-center gap-1">
                        <Clock size={14} />
                        {new Date(a.created_at).toLocaleTimeString()}
                      </span>

                    </CardDescription>

                  </div>

                  {/* RIGHT */}
                  <div className="flex items-center gap-3">

                    <Badge className={getPriorityBadge(a.priority)}>
                      {a.priority.toUpperCase()}
                    </Badge>

                    {expanded ? (
                      <ChevronUp size={18} />
                    ) : (
                      <ChevronDown size={18} />
                    )}

                  </div>

                </div>

              </CardHeader>

              {expanded && (
                <CardContent className="pt-0">
                  <div className="border-t pt-4">
                    <p className="text-sm leading-relaxed text-gray-700 whitespace-pre-wrap">
                      {a.message}
                    </p>

                    {a.expires_at && (
                      <p className="text-xs text-gray-400 mt-3">
                        Expires: {new Date(a.expires_at).toLocaleString()}
                      </p>
                    )}
                  </div>
                </CardContent>
              )}

            </Card>
          )
        })}

      </div>

      {/* FOOTER COUNT */}
      <div className="mt-8 text-center text-xs text-gray-400">
        Showing {filtered.length} announcements
      </div>

    </div>
  )
}
