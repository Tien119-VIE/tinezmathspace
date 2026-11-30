import React from 'react';
import {categoryLabels, themeFor} from '../shared/catalog.mjs';

export function CourseView({
  courses, activeCourse, onCourseChange, lessons, progress, query,
  onQueryChange, onOpen, formatDate, renderStatus,
}) {
  if (!courses.length) {
    return <section className="course-empty">Bạn chưa được cấp khóa học. Liên hệ thầy để được hỗ trợ.</section>;
  }

  const total = lessons.length;
  const done = lessons.filter(lesson => progress[lesson.id]?.completed).length;
  const percent = total ? Math.round(done * 100 / total) : 0;
  const search = query.trim().toLowerCase();
  const visible = lessons.filter(lesson => lesson.title.toLowerCase().includes(search));
  const hasDuplicateCategory = category => courses.filter(item => item.category === category).length > 1;

  return (
    <div className="course-view">
      <nav className="course-picker" aria-label="Chọn khóa học">
        {courses.map(item => (
          <button
            type="button"
            key={item.id}
            aria-pressed={item.id === activeCourse?.id}
            onClick={() => onCourseChange(item.id)}
          >
            {hasDuplicateCategory(item.category) ? item.title : categoryLabels[item.category] || item.title}
          </button>
        ))}
      </nav>
      {activeCourse && (
        <>
          <div className="course-overview">
            <div>
              <span className="eyebrow">{themeFor(activeCourse.category).label}</span>
              <h2>{activeCourse.title}</h2>
              <p>{activeCourse.description}</p>
              <div className="topic-tags">
                {themeFor(activeCourse.category).topics.map(topic => <span key={topic}>{topic}</span>)}
              </div>
            </div>
            <div className="course-meter">
              <span className="meter-ring" style={{'--progress': percent + '%'}} aria-hidden="true">
                <span>{percent}%</span>
              </span>
              <div><strong>Tiến độ học</strong><span>{done}/{total} bài hoàn thành</span></div>
            </div>
          </div>
          <div className="course-layout">
            <section className="course-lessons" aria-label="Danh sách bài giảng">
              {visible.map(lesson => (
                <button type="button" className="lesson-row" key={lesson.id} onClick={() => onOpen(lesson)}>
                  <span className="lesson-number" aria-hidden="true">▷</span>
                  <span className="lesson-name">
                    <strong>{lesson.title}</strong>
                    <small>{formatDate(lesson.scheduled_at)} · {lesson.resources.filter(r => r.kind === 'record').length} record</small>
                  </span>
                  {renderStatus(lesson.status)}
                  <span>{progress[lesson.id]?.completed ? '✓ Đã học' : 'Xem bài'}</span>
                </button>
              ))}
              {!visible.length && (
                <p className="course-empty">
                  {total ? 'Không tìm thấy bài học phù hợp.' : 'Khóa học này chưa có bài giảng.'}
                </p>
              )}
            </section>
            <section className="course-index" aria-label="Mục lục bài giảng">
              <h3>Mục lục bài giảng</h3>
              <progress value={percent} max="100" aria-label="Tiến độ học" />
              <input aria-label="Tìm bài học" type="search" placeholder="Tìm bài trong khóa…" value={query} onChange={event => onQueryChange(event.target.value)} />
              {!!total && <p role="status">{visible.length} / {total} bài hiển thị</p>}
              {!!visible.length && (
                <ul>
                  {visible.map(lesson => (
                    <li key={lesson.id}>
                      <button type="button" onClick={() => onOpen(lesson)}>
                        {progress[lesson.id]?.completed && <span aria-label="Đã hoàn thành">✓ </span>}
                        {lesson.title}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
