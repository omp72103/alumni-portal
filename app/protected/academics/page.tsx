"use client"

import type React from "react"
import { createClient } from "@/lib/supabase/client"
import { useState, useEffect } from "react"

interface AcademicRecord {
  id: string
  semester: number
  cgpa: number
  total_marks: number
  obtained_marks: number
}

export default function AcademicsPage() {
  const [records, setRecords] = useState<AcademicRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const [formData, setFormData] = useState({
    semester: 1,
    total_marks: "",
    obtained_marks: "",
  })

  useEffect(() => {
    loadRecords()
  }, [])

  const loadRecords = async () => {
    const supabase = createClient()

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (user) {
      const { data } = await supabase
        .from("academic_records")
        .select("*")
        .eq("user_id", user.id)
        .order("semester", { ascending: true })

      setRecords(data || [])
    }

    setLoading(false)
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null)
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  // 🔥 CALCULATIONS
  const calculatePercentage = (obtained: number, total: number) => {
    return total ? (obtained / total) * 100 : 0
  }

  const calculateCGPA = (percentage: number) => {
    return percentage / 9.5
  }

  // 🔥 UPDATED VALIDATION (NO CGPA)
  const validateForm = () => {
    const { semester, total_marks, obtained_marks } = formData

    if (!semester || !total_marks || !obtained_marks) {
      return "All fields are required"
    }

    if (semester < 1 || semester > 8) {
      return "Semester must be between 1 and 8"
    }

    if (Number(total_marks) <= 0) {
      return "Total marks must be greater than 0"
    }

    if (Number(obtained_marks) < 0) {
      return "Obtained marks cannot be negative"
    }

    if (Number(obtained_marks) > Number(total_marks)) {
      return "Obtained marks cannot exceed total marks"
    }

    const exists = records.some((r) => r.semester === Number(semester))
    if (exists) {
      return "Record for this semester already exists"
    }

    return null
  }

  const handleAddRecord = async () => {
    const validationError = validateForm()
    if (validationError) {
      setError(validationError)
      return
    }

    const supabase = createClient()
    setSaving(true)
    setError(null)

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      setError("User not authenticated")
      setSaving(false)
      return
    }

    const total = Number(formData.total_marks)
    const obtained = Number(formData.obtained_marks)

    // 🔥 AUTO CALCULATE CGPA
    const percentage = calculatePercentage(obtained, total)
    const cgpa = calculateCGPA(percentage)

    const { error: insertError } = await supabase.from("academic_records").insert({
      user_id: user.id,
      semester: formData.semester,
      total_marks: total,
      obtained_marks: obtained,
      cgpa: Number(cgpa.toFixed(2)), // ✅ stored same column
    })

    if (insertError) {
      setError("Failed to save record")
      setSaving(false)
      return
    }

    setFormData({
      semester: 1,
      total_marks: "",
      obtained_marks: "",
    })

    setShowForm(false)
    loadRecords()
    setSaving(false)
  }

  const handleDeleteRecord = async (id: string) => {
    const supabase = createClient()

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) return

    const { error } = await supabase
      .from("academic_records")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id)

    if (error) {
      setError("Failed to delete record")
      return
    }

    loadRecords()
  }

  const calculatePercentageDisplay = (obtained: number, total: number) => {
    return total ? ((obtained / total) * 100).toFixed(1) : "0"
  }

  const averageCGPA =
    records.length > 0
      ? (
          records.reduce((sum, r) => sum + r.cgpa, 0) / records.length
        ).toFixed(2)
      : "0"

  const bestCGPA =
    records.length > 0
      ? Math.max(...records.map((r) => r.cgpa)).toFixed(2)
      : "0"

  if (loading) {
    return <div className="p-10 text-center">Loading...</div>
  }

  return (
    <div className="min-h-screen bg-white px-8 py-10">

      <div className="max-w-6xl mx-auto">

        <h1 className="text-3xl font-semibold mb-6">Academic Records</h1>

        {error && (
          <div className="mb-4 p-3 border border-red-300 text-red-600 text-sm rounded">
            {error}
          </div>
        )}

        <button
          onClick={() => setShowForm(!showForm)}
          className="mb-6 border px-4 py-2 rounded-md text-sm"
        >
          {showForm ? "Cancel" : "Add Record"}
        </button>

        {/* FORM */}
        {showForm && (
          <div className="border p-4 rounded mb-6 space-y-3">

            <input
              type="number"
              placeholder="Semester"
              value={formData.semester}
              onChange={(e) =>
                setFormData({ ...formData, semester: Number(e.target.value) })
              }
              className="border px-3 py-2 w-full"
            />

            <input
              type="number"
              placeholder="Total Marks"
              name="total_marks"
              value={formData.total_marks}
              onChange={handleInputChange}
              className="border px-3 py-2 w-full"
            />

            <input
              type="number"
              placeholder="Obtained Marks"
              name="obtained_marks"
              value={formData.obtained_marks}
              onChange={handleInputChange}
              className="border px-3 py-2 w-full"
            />

            <button
              onClick={handleAddRecord}
              disabled={saving}
              className="border px-4 py-2 rounded"
            >
              {saving ? "Saving..." : "Save"}
            </button>
          </div>
        )}

        {/* TABLE */}
        <div className="border rounded overflow-hidden">

          <div className="grid grid-cols-5 bg-gray-100 px-4 py-2 text-sm font-medium">
            <div>Semester</div>
            <div>CGPA</div>
            <div>Marks</div>
            <div>Percentage</div>
            <div>Action</div>
          </div>

          {records.map((record) => {
            const percentage = calculatePercentageDisplay(
              record.obtained_marks,
              record.total_marks
            )

            return (
              <div
                key={record.id}
                className="grid grid-cols-5 px-4 py-3 border-t text-sm"
              >
                <div>{record.semester}</div>
                <div>{record.cgpa}</div>
                <div>
                  {record.obtained_marks}/{record.total_marks}
                </div>
                <div>{percentage}%</div>
                <div>
                  <button
                    onClick={() => handleDeleteRecord(record.id)}
                    className="text-red-500"
                  >
                    Delete
                  </button>
                </div>
              </div>
            )
          })}

        </div>

      </div>
    </div>
  )
}
