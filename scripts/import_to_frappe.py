"""
Idempotent Frappe LMS importer for Quantum Nova Labs.
Reads output/frappe_lms_bundle/qnova_course_bundle.json and creates/updates:
  - 1 LMS Course (paid, certificate-enabled)
  - 12 Course Chapters (B1..B12)
  - 38 Video Course Lessons (with embedded Quiz + Practice Assignment)
  - 12 Module-End Hands-On Simulator Project Lessons
  - 38 LMS Quizzes + Questions
  - 50 LMS Assignments (38 class assignments + 12 module simulator projects)

Run inside Frappe bench container:
  bench --site lms.localhost execute import_to_frappe.run --kwargs "{'bundle_path': '/workspace/qnova_course_bundle.json'}"
"""
import json
import os


def run(bundle_path="output/frappe_lms_bundle/qnova_course_bundle.json"):
    import frappe

    if not os.path.exists(bundle_path):
        frappe.throw(f"Bundle not found: {bundle_path}")

    with open(bundle_path, "r", encoding="utf-8") as f:
        bundle = json.load(f)

    course_data = bundle["course"]
    course_title = course_data["title"]
    existing_course = frappe.db.exists("LMS Course", {"title": course_title})
    if existing_course:
        course_doc = frappe.get_doc("LMS Course", existing_course)
    else:
        course_doc = frappe.new_doc("LMS Course")

    course_doc.update({
        "title": course_title,
        "short_introduction": course_data.get("short_introduction", ""),
        "published": course_data.get("published", 1),
        "paid_course": course_data.get("paid_course", 1),
        "course_price": course_data.get("course_price", 4999),
        "currency": course_data.get("currency", "INR"),
        "amount_usd": course_data.get("amount_usd", 79),
        "enable_certification": course_data.get("enable_certification", 1),
        "paid_certificate": course_data.get("paid_certificate", 0),
        "disable_self_learning": course_data.get("disable_self_learning", 0),
    })
    course_doc.save(ignore_permissions=True)

    # Create/update Chapters
    chapter_map = {}
    for ch in bundle.get("chapters", []):
        ch_name = frappe.db.exists("Course Chapter", {"title": ch["title"], "course": course_doc.name})
        if ch_name:
            ch_doc = frappe.get_doc("Course Chapter", ch_name)
        else:
            ch_doc = frappe.new_doc("Course Chapter")
        ch_doc.update({"title": ch["title"], "course": course_doc.name})
        ch_doc.save(ignore_permissions=True)
        chapter_map[ch["name"]] = ch_doc.name

    # Create/update Quizzes
    quiz_map = {}
    for q in bundle.get("quizzes", []):
        q_name = frappe.db.exists("LMS Quiz", {"title": q["title"]})
        if q_name:
            q_doc = frappe.get_doc("LMS Quiz", q_name)
            q_doc.questions = []
        else:
            q_doc = frappe.new_doc("LMS Quiz")
        q_doc.title = q["title"]
        q_doc.passing_percentage = q.get("passing_percentage", 70)
        q_doc.course = course_doc.name
        for item in q.get("questions", []):
            q_doc.append("questions", {
                "question": item["question"],
                "type": item.get("type", "Choices"),
                "option_1": item.get("option_1", ""),
                "option_2": item.get("option_2", ""),
                "option_3": item.get("option_3", ""),
                "option_4": item.get("option_4", ""),
                "is_correct_1": item.get("is_correct_1", 0),
                "is_correct_2": item.get("is_correct_2", 0),
                "is_correct_3": item.get("is_correct_3", 0),
                "is_correct_4": item.get("is_correct_4", 0),
                "explanation": item.get("explanation", ""),
            })
        q_doc.save(ignore_permissions=True)
        quiz_map[q["name"]] = q_doc.name

    # Create/update Assignments & Hands-On Projects
    assign_map = {}
    for a in bundle.get("assignments", []) + bundle.get("hands_on_projects", []):
        a_name = frappe.db.exists("LMS Assignment", {"title": a["title"]})
        if a_name:
            a_doc = frappe.get_doc("LMS Assignment", a_name)
        else:
            a_doc = frappe.new_doc("LMS Assignment")
        a_doc.update({
            "title": a["title"],
            "type": a.get("type", "URL"),
            "question": a.get("question", ""),
        })
        a_doc.save(ignore_permissions=True)
        assign_map[a["name"]] = a_doc.name

    # Create/update Lessons (interleaving video lessons + quiz + assignment, then module project)
    for lesson in bundle.get("lessons", []):
        ch_id = chapter_map.get(lesson["chapter"])
        if not ch_id:
            continue
        cid = lesson["name"]
        quiz_id = quiz_map.get(f"{cid}_QUIZ")
        assign_id = assign_map.get(f"{cid}_ASSIGN")
        body = lesson.get("body", "")
        if quiz_id:
            body += f"\n\n---\n### Knowledge Check Quiz\n{{{{ Quiz('{quiz_id}') }}}}"
        if assign_id:
            body += f"\n\n### Practice Assignment\n{{{{ Assignment('{assign_id}') }}}}"

        l_name = frappe.db.exists("Course Lesson", {"title": lesson["title"], "chapter": ch_id})
        if l_name:
            l_doc = frappe.get_doc("Course Lesson", l_name)
        else:
            l_doc = frappe.new_doc("Course Lesson")
        l_doc.update({
            "title": lesson["title"],
            "chapter": ch_id,
            "course": course_doc.name,
            "body": body,
            "include_in_preview": lesson.get("include_in_preview", 0),
        })
        l_doc.save(ignore_permissions=True)

    for proj in bundle.get("hands_on_projects", []):
        ch_id = chapter_map.get(proj["chapter"])
        if not ch_id:
            continue
        proj_assign_id = assign_map.get(proj["name"])
        body = (
            f"## {proj['title']}\n\n"
            f"{proj['question']}\n\n"
            f"{{{{ Assignment('{proj_assign_id}') }}}}"
        )
        l_name = frappe.db.exists("Course Lesson", {"title": proj["title"], "chapter": ch_id})
        if l_name:
            l_doc = frappe.get_doc("Course Lesson", l_name)
        else:
            l_doc = frappe.new_doc("Course Lesson")
        l_doc.update({
            "title": proj["title"],
            "chapter": ch_id,
            "course": course_doc.name,
            "body": body,
        })
        l_doc.save(ignore_permissions=True)

    frappe.db.commit()
    print(f"Imported course '{course_doc.name}' with {len(chapter_map)} chapters, {len(quiz_map)} quizzes, {len(assign_map)} assignments.")
