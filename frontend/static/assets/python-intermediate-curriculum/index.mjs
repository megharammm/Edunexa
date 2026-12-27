// Python Intermediate course registration for the existing curriculum pipeline.
//
// The lessons keep their own directory and never enter the Python Basics course.
import { lesson as module1Lesson01 } from "./module1-lesson-01.mjs";
import { lesson as module1Lesson02 } from "./module1-lesson-02.mjs";
import { lesson as module1Lesson03 } from "./module1-lesson-03.mjs";
import { lesson as module1Lesson04 } from "./module1-lesson-04.mjs";
import { lesson as module1Lesson05 } from "./module1-lesson-05.mjs";
import { lesson as module1Lesson06 } from "./module1-lesson-06.mjs";
import { lesson as module1Lesson07 } from "./module1-lesson-07.mjs";
import { lesson as module6Lesson01 } from "./module6-lesson-01.mjs";
import { lesson as module6Lesson02 } from "./module6-lesson-02.mjs";
import { lesson as module6Lesson03 } from "./module6-lesson-03.mjs";
import { lesson as module6Lesson04 } from "./module6-lesson-04.mjs";
import { lesson as module6Lesson05 } from "./module6-lesson-05.mjs";
import { lesson as module6Lesson06 } from "./module6-lesson-06.mjs";
import { lesson as module5Lesson01 } from "./module5-lesson-01.mjs";
import { lesson as module5Lesson02 } from "./module5-lesson-02.mjs";
import { lesson as module5Lesson03 } from "./module5-lesson-03.mjs";
import { lesson as module5Lesson04 } from "./module5-lesson-04.mjs";
import { lesson as module5Lesson05 } from "./module5-lesson-05.mjs";
import { lesson as module5Lesson06 } from "./module5-lesson-06.mjs";
import { lesson as module4Lesson01 } from "./module4-lesson-01.mjs";
import { lesson as module4Lesson02 } from "./module4-lesson-02.mjs";
import { lesson as module4Lesson03 } from "./module4-lesson-03.mjs";
import { lesson as module4Lesson04 } from "./module4-lesson-04.mjs";
import { lesson as module4Lesson05 } from "./module4-lesson-05.mjs";
import { lesson as module3Lesson01 } from "./module3-lesson-01.mjs";
import { lesson as module3Lesson02 } from "./module3-lesson-02.mjs";
import { lesson as module3Lesson03 } from "./module3-lesson-03.mjs";
import { lesson as module3Lesson04 } from "./module3-lesson-04.mjs";
import { lesson as module3Lesson05 } from "./module3-lesson-05.mjs";
import { lesson as module3Lesson06 } from "./module3-lesson-06.mjs";
import { lesson as module2Lesson01 } from "./module2-lesson-01.mjs";
import { lesson as module2Lesson02 } from "./module2-lesson-02.mjs";
import { lesson as module2Lesson03 } from "./module2-lesson-03.mjs";
import { lesson as module2Lesson04 } from "./module2-lesson-04.mjs";
import { lesson as module2Lesson05 } from "./module2-lesson-05.mjs";
import { lesson as module2Lesson06 } from "./module2-lesson-06.mjs";

export const PYTHON_INTERMEDIATE_COURSE_SLUG = "python-programming-intermediate";

export const PYTHON_INTERMEDIATE_MODULE_ONE_LESSONS = [
  module1Lesson01,
  module1Lesson02,
  module1Lesson03,
  module1Lesson04,
  module1Lesson05,
  module1Lesson06,
  module1Lesson07
];

export const PYTHON_INTERMEDIATE_MODULE_THREE_LESSONS = [
  module3Lesson01,
  module3Lesson02,
  module3Lesson03,
  module3Lesson04,
  module3Lesson05,
  module3Lesson06
];

export const PYTHON_INTERMEDIATE_MODULE_FOUR_LESSONS = [
  module4Lesson01,
  module4Lesson02,
  module4Lesson03,
  module4Lesson04,
  module4Lesson05
];

export const PYTHON_INTERMEDIATE_MODULE_FIVE_LESSONS = [
  module5Lesson01,
  module5Lesson02,
  module5Lesson03,
  module5Lesson04,
  module5Lesson05,
  module5Lesson06
];

export const PYTHON_INTERMEDIATE_MODULE_SIX_LESSONS = [
  module6Lesson01,
  module6Lesson02,
  module6Lesson03,
  module6Lesson04,
  module6Lesson05,
  module6Lesson06
];

export const PYTHON_INTERMEDIATE_MODULE_TWO_LESSONS = [
  module2Lesson01,
  module2Lesson02,
  module2Lesson03,
  module2Lesson04,
  module2Lesson05,
  module2Lesson06
];

export const INTERMEDIATE_MODULE_TWO_OUTCOMES = [
  "Define classes, create instances and explain what self refers to.",
  "Distinguish instance state from class-level state and protect values with properties.",
  "Implement the supported dunder methods and explain when Python calls them.",
  "Reuse a class through single inheritance and resolve behaviour with super().",
  "Choose composition or inheritance deliberately and describe what @dataclass generates."
];
