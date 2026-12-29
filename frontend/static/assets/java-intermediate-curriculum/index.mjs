import { lesson as module2Lesson01 } from "./module2-lesson-01.mjs";
import { lesson as module2Lesson02 } from "./module2-lesson-02.mjs";
import { lesson as module2Lesson03 } from "./module2-lesson-03.mjs";
import { lesson as module2Lesson04 } from "./module2-lesson-04.mjs";
import { lesson as module2Lesson05 } from "./module2-lesson-05.mjs";
import { lesson as module3Lesson01 } from "./module3-lesson-01.mjs";
import { lesson as module3Lesson02 } from "./module3-lesson-02.mjs";
import { lesson as module3Lesson03 } from "./module3-lesson-03.mjs";
import { lesson as module3Lesson04 } from "./module3-lesson-04.mjs";
import { lesson as module3Lesson05 } from "./module3-lesson-05.mjs";
import { lesson as module4Lesson01 } from "./module4-lesson-01.mjs";
import { lesson as module4Lesson02 } from "./module4-lesson-02.mjs";
import { lesson as module4Lesson03 } from "./module4-lesson-03.mjs";
import { lesson as module4Lesson04 } from "./module4-lesson-04.mjs";



// Java Intermediate course registration for the existing curriculum pipeline.
//
// The lessons keep their own directory and never enter any Python or C course.
// Module 1 is being authored; the arrays grow as lessons land.
// Execution of Java code steps is gated on the approved Java runner.

import { lesson as module1Lesson01 } from "./module1-lesson-01.mjs";
import { lesson as module1Lesson02 } from "./module1-lesson-02.mjs";
import { lesson as module1Lesson03 } from "./module1-lesson-03.mjs";
import { lesson as module1Lesson04 } from "./module1-lesson-04.mjs";
import { lesson as module1Lesson05 } from "./module1-lesson-05.mjs";
import { lesson as module1Lesson06 } from "./module1-lesson-06.mjs";
import { lesson as module1Lesson07 } from "./module1-lesson-07.mjs";

export const JAVA_INTERMEDIATE_COURSE_SLUG = "java-programming-intermediate";

export const JAVA_INTERMEDIATE_MODULE_TWO_LESSONS = [
  module2Lesson01,
  module2Lesson02,
  module2Lesson03,
  module2Lesson04,
  module2Lesson05
];

export const JAVA_INTERMEDIATE_MODULE_ONE_LESSONS = [
  module1Lesson01,
  module1Lesson02,
  module1Lesson03,
  module1Lesson04,
  module1Lesson05,
  module1Lesson06,
  module1Lesson07
];

export const JAVA_INTERMEDIATE_MODULE_ONE_OUTCOMES = [
  "Read a method signature and tell methods apart by it.",
  "Predict which overload the compiler chooses.",
  "Explain that Java passes arguments by value.",
  "Fix a missing return statement from its compiler message."
];

export const JAVA_INTERMEDIATE_MODULE_THREE_LESSONS = [
  module3Lesson01,
  module3Lesson02,
  module3Lesson03,
  module3Lesson04,
  module3Lesson05
];

export const JAVA_INTERMEDIATE_MODULE_FOUR_LESSONS = [
  module4Lesson01,
  module4Lesson02,
  module4Lesson03,
  module4Lesson04
];
